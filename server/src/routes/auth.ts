import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { getCollections } from '../db.js';
import { AuthedRequest, requireCustomerAuth, signCustomerToken } from '../middleware/auth.js';
import { CartItemDoc, CustomerDoc, MAX_ORDER_ITEMS } from '../models/types.js';

const router = Router();

function clampCartItems(items: CartItemDoc[]): CartItemDoc[] {
  let remaining = MAX_ORDER_ITEMS;
  const result: CartItemDoc[] = [];

  for (const item of items) {
    if (remaining <= 0) break;
    const qty = Math.min(Math.max(1, Math.floor(item.quantity)), remaining);
    result.push({ ...item, quantity: qty });
    remaining -= qty;
  }
  return result;
}

async function mergeGuestCartIntoCustomer(guestId: string | undefined, customerId: string): Promise<CartItemDoc[]> {
  const { carts } = await getCollections();
  const userKey = `user:${customerId}`;
  const userCart = await carts.findOne({ ownerKey: userKey });
  let merged = userCart?.items ? [...userCart.items] : [];

  if (guestId) {
    const guestKey = `guest:${guestId}`;
    const guestCart = await carts.findOne({ ownerKey: guestKey });
    if (guestCart?.items?.length) {
      for (const gItem of guestCart.items) {
        const match = merged.find(
          (u) => u.productId === gItem.productId && u.colorway === gItem.colorway
        );
        if (match) {
          match.quantity += gItem.quantity;
        } else {
          merged.push({ ...gItem });
        }
      }
      await carts.deleteOne({ ownerKey: guestKey });
    }
  }

  merged = clampCartItems(merged);
  await carts.updateOne(
    { ownerKey: userKey },
    {
      $set: {
        ownerKey: userKey,
        customerId,
        items: merged,
        updatedAt: new Date(),
      },
    },
    { upsert: true }
  );

  return merged;
}

function sanitizeCustomer(doc: CustomerDoc) {
  return {
    id: doc.id,
    name: doc.name,
    email: doc.email,
    phone: doc.phone || '',
    city: doc.city || '',
    address: doc.address || '',
  };
}

router.post('/register', async (req: AuthedRequest, res) => {
  try {
    const { customers } = await getCollections();
    const { name, email, password, phone, city, address } = req.body as {
      name?: string;
      email?: string;
      password?: string;
      phone?: string;
      city?: string;
      address?: string;
    };

    if (!name?.trim() || !email?.trim() || !password || password.length < 6) {
      res.status(400).json({ error: 'Name, valid email, and a password of at least 6 characters are required.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await customers.findOne({ email: normalizedEmail });
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      return;
    }

    const now = new Date();
    const customer: CustomerDoc = {
      id: crypto.randomUUID(),
      name: name.trim(),
      email: normalizedEmail,
      passwordHash: await bcrypt.hash(password, 10),
      phone: phone?.trim() || '',
      city: city?.trim() || '',
      address: address?.trim() || '',
      createdAt: now,
      updatedAt: now,
    };

    await customers.insertOne(customer);
    const mergedCart = await mergeGuestCartIntoCustomer(req.guestId, customer.id);
    const token = signCustomerToken({ customerId: customer.id, email: customer.email });

    res.status(201).json({
      token,
      customer: sanitizeCustomer(customer),
      cart: mergedCart,
    });
  } catch (err) {
    console.error('POST /api/auth/register failed:', err);
    res.status(500).json({ error: 'Could not create your account right now.' });
  }
});

router.post('/login', async (req: AuthedRequest, res) => {
  try {
    const { customers } = await getCollections();
    const { email, password } = req.body as { email?: string; password?: string };

    if (!email?.trim() || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const customer = await customers.findOne({ email: email.trim().toLowerCase() });
    if (!customer) {
      res.status(401).json({ error: 'Incorrect email or password.' });
      return;
    }

    const valid = await bcrypt.compare(password, customer.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Incorrect email or password.' });
      return;
    }

    const mergedCart = await mergeGuestCartIntoCustomer(req.guestId, customer.id);
    const token = signCustomerToken({ customerId: customer.id, email: customer.email });

    res.json({
      token,
      customer: sanitizeCustomer(customer),
      cart: mergedCart,
    });
  } catch (err) {
    console.error('POST /api/auth/login failed:', err);
    res.status(500).json({ error: 'Unable to sign in right now.' });
  }
});

router.get('/me', requireCustomerAuth, async (req: AuthedRequest, res) => {
  try {
    const { customers, quotes } = await getCollections();
    const customer = await customers.findOne({ id: req.auth!.customerId });
    if (!customer) {
      res.status(404).json({ error: 'Customer profile not found.' });
      return;
    }
    const history = await quotes
      .find({ customerId: customer.id })
      .sort({ createdAt: -1 })
      .limit(20)
      .toArray();

    res.json({
      customer: sanitizeCustomer(customer),
      quotes: history,
    });
  } catch (err) {
    console.error('GET /api/auth/me failed:', err);
    res.status(500).json({ error: 'Unable to load your profile.' });
  }
});

router.put('/me', requireCustomerAuth, async (req: AuthedRequest, res) => {
  try {
    const { customers } = await getCollections();
    const { name, phone, city, address } = req.body as {
      name?: string;
      phone?: string;
      city?: string;
      address?: string;
    };

    await customers.updateOne(
      { id: req.auth!.customerId },
      {
        $set: {
          ...(name?.trim() ? { name: name.trim() } : {}),
          ...(phone !== undefined ? { phone: phone.trim() } : {}),
          ...(city !== undefined ? { city: city.trim() } : {}),
          ...(address !== undefined ? { address: address.trim() } : {}),
          updatedAt: new Date(),
        },
      }
    );

    const updated = await customers.findOne({ id: req.auth!.customerId });
    if (!updated) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }
    res.json({ customer: sanitizeCustomer(updated) });
  } catch (err) {
    console.error('PUT /api/auth/me failed:', err);
    res.status(500).json({ error: 'Unable to update profile.' });
  }
});

export default router;
