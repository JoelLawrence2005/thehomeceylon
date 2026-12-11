require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Product, User, Quote } = require('./models');
const { sendQuoteNotification, sendBespokeNotification } = require('./mailer');

const app = express();
app.use(cors());
app.use(express.json());

const MAX_ITEMS = Number(process.env.MAX_ORDER_ITEMS) || 10;

function optionalAuth(req, _res, next) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    try {
      req.user = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);
    } catch (_) {
      // Invalid or expired token falls back to guest
    }
  }
  next();
}

function capCartItems(items) {
  let remaining = MAX_ITEMS;
  const result = [];
  for (const item of items) {
    if (!item || !item.productId || !item.colorway) continue;
    const qty = Math.min(Math.max(1, Number(item.quantity) || 1), remaining);
    if (qty > 0) {
      result.push({
        productId: String(item.productId),
        colorway: String(item.colorway),
        quantity: qty,
      });
      remaining -= qty;
    }
    if (remaining <= 0) break;
  }
  return result;
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, maxOrderItems: MAX_ITEMS });
});

// 1. Live Product Catalogue (reads directly from MongoDB)
app.get('/api/products', async (_req, res) => {
  try {
    const products = await Product.find({ inStock: true }).sort({ createdAt: 1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch products.' });
  }
});

// 2. Customer Registration (merges guest cart & wishlist)
app.post('/api/auth/register', async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      phone = '',
      shippingCity = '',
      guestCart = [],
      guestWishlist = [],
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(400).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      phone: phone.trim(),
      shippingCity: shippingCity.trim(),
      cart: capCartItems(guestCart),
      wishlist: Array.from(new Set(guestWishlist)),
    });

    const token = jwt.sign({ id: user._id, email: user.email }, process.env.JWT_SECRET, {
      expiresIn: '30d',
    });

    res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        shippingCity: user.shippingCity,
        cart: user.cart,
        wishlist: user.wishlist,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Registration failed.' });
  }
});

// 3. Customer Login (merges guest cart & wishlist up to MAX_ITEMS)
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password, guestCart = [], guestWishlist = [] } = req.body;
    const user = await User.findOne({ email: (email || '').toLowerCase().trim() });
    if (!user || !(await bcrypt.compare(password || '', user.passwordHash))) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (Array.isArray(guestCart) && guestCart.length > 0) {
      const merged = [...user.cart.map((c) => ({ ...c.toObject() }))];
      for (const gItem of guestCart) {
        const found = merged.find(
          (i) => i.productId === gItem.productId && i.colorway === gItem.colorway
        );
        if (found) {
          found.quantity += Number(gItem.quantity) || 1;
        } else {
          merged.push({
            productId: gItem.productId,
            colorway: gItem.colorway,
            quantity: Number(gItem.quantity) || 1,
          });
        }
      }
      user.cart = capCartItems(merged);
    }

    if (Array.isArray(guestWishlist) && guestWishlist.length > 0) {
      user.wishlist = Array.from(new Set([...user.wishlist, ...guestWishlist]));
    }

    await user.save();

    const token = jwt.sign({ id: user._id, email: user.email }, process.env.JWT_SECRET, {
      expiresIn: '30d',
    });

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        shippingCity: user.shippingCity,
        cart: user.cart,
        wishlist: user.wishlist,
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Login failed.' });
  }
});

// 4. Sync Basket & Wishlist for Logged-in Customers
app.put('/api/user/sync', optionalAuth, async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  try {
    const { cart, wishlist } = req.body;
    const update = {};
    if (Array.isArray(cart)) {
      const totalQty = cart.reduce((sum, i) => sum + (Number(i.quantity) || 0), 0);
      if (totalQty > MAX_ITEMS) {
        return res.status(400).json({ error: `Maximum ${MAX_ITEMS} items allowed per basket.` });
      }
      update.cart = capCartItems(cart);
    }
    if (Array.isArray(wishlist)) {
      update.wishlist = Array.from(new Set(wishlist));
    }

    const user = await User.findByIdAndUpdate(req.user.id, update, { new: true });
    res.json({ cart: user.cart, wishlist: user.wishlist });
  } catch (err) {
    res.status(500).json({ error: 'Failed to sync user data.' });
  }
});

// 5. Submit Order / Quote Request (works for BOTH Guests and Logged-In Customers)
app.post('/api/quotes', optionalAuth, async (req, res) => {
  try {
    const { customer, items, currency = 'USD' } = req.body;
    if (!customer || !customer.name || !customer.email || !customer.shippingCity) {
      return res.status(400).json({ error: 'Name, email, and city/country are required.' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Your bag is empty.' });
    }

    const totalItems = items.reduce((sum, i) => sum + (Number(i.quantity) || 0), 0);
    if (totalItems > MAX_ITEMS) {
      return res.status(400).json({
        error: `Maximum ${MAX_ITEMS} items allowed per order request.`,
      });
    }

    const productIds = items.map((i) => i.productId);
    const dbProducts = await Product.find({ id: { $in: productIds } });

    let estimatedTotalUSD = 0;
    let estimatedTotalLKR = 0;

    const verifiedItems = items.map((item) => {
      const prod = dbProducts.find((p) => p.id === item.productId);
      if (!prod) {
        throw new Error(`Product "${item.productId}" is no longer available.`);
      }
      const qty = Number(item.quantity);
      estimatedTotalUSD += prod.priceUSD * qty;
      estimatedTotalLKR += prod.priceLKR * qty;
      return {
        productId: prod.id,
        name: prod.name,
        colorway: item.colorway || (prod.colorways[0] && prod.colorways[0].name) || 'Standard',
        quantity: qty,
        unitPriceUSD: prod.priceUSD,
        unitPriceLKR: prod.priceLKR,
      };
    });

    const quoteNumber = `THC-${Math.floor(100000 + Math.random() * 900000)}`;
    const quote = await Quote.create({
      quoteNumber,
      customer: {
        userId: req.user ? req.user.id : null,
        isGuest: !req.user,
        name: customer.name.trim(),
        email: customer.email.trim(),
        phone: (customer.phone || '').trim(),
        shippingCity: customer.shippingCity.trim(),
        notes: (customer.notes || '').trim(),
      },
      currency: currency === 'LKR' ? 'LKR' : 'USD',
      items: verifiedItems,
      totalItems,
      estimatedTotalUSD,
      estimatedTotalLKR,
    });

    if (req.user) {
      await User.findByIdAndUpdate(req.user.id, {
        cart: [],
        phone: customer.phone || undefined,
        shippingCity: customer.shippingCity || undefined,
      });
    }

    await sendQuoteNotification(quote);

    res.status(201).json({
      message: 'Order quote submitted and team notified.',
      quoteNumber,
    });
  } catch (err) {
    console.error('Quote submission error:', err);
    res.status(500).json({ error: err.message || 'Failed to submit order request.' });
  }
});

// 6. Bespoke Studio Form -> Emails thehomeceylon@gmail.com
app.post('/api/bespoke', async (req, res) => {
  try {
    const { name, email, message } = req.body;
    if (!name || !email || !message) {
      return res.status(400).json({ error: 'All fields are required.' });
    }
    await sendBespokeNotification({ name, email, message });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to send inquiry.' });
  }
});

const PORT = process.env.PORT || 5000;
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('Connected to MongoDB Atlas (thehomeceylon)');
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  });
