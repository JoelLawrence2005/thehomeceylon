import { Router } from 'express';
import { getCollections } from '../db.js';
import { AuthedRequest, requireCustomerAuth } from '../middleware/auth.js';
import { BespokeInquiryDoc, CartItemDoc, MAX_ORDER_ITEMS, QuoteDoc } from '../models/types.js';
import { sendBespokeInquiryEmail, sendQuoteEmails } from '../services/mailer.js';

const router = Router();

router.get('/mine', requireCustomerAuth, async (req: AuthedRequest, res) => {
  try {
    const { quotes } = await getCollections();
    const list = await quotes
      .find({ customerId: req.auth!.customerId })
      .sort({ createdAt: -1 })
      .limit(25)
      .toArray();
    res.json({ quotes: list });
  } catch (err) {
    console.error('GET /api/quotes/mine failed:', err);
    res.status(500).json({ error: 'Unable to fetch quote history.' });
  }
});

router.post('/', async (req: AuthedRequest, res) => {
  try {
    const { items, customer, note, currency } = req.body as {
      items?: CartItemDoc[];
      customer?: {
        name?: string;
        email?: string;
        phone?: string;
        city?: string;
        address?: string;
      };
      note?: string;
      currency?: 'USD' | 'LKR';
    };

    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Your bag is empty.' });
      return;
    }

    if (!customer?.name?.trim() || !customer?.email?.trim() || !customer?.city?.trim()) {
      res.status(400).json({ error: 'Full name, email address, and delivery city are required.' });
      return;
    }

    const cleanItems: CartItemDoc[] = items
      .filter((item) => item.productId && Number(item.quantity) > 0)
      .map((item) => ({
        productId: String(item.productId),
        name: String(item.name),
        image: String(item.image || ''),
        colorway: String(item.colorway || 'Standard'),
        priceUSD: Number(item.priceUSD) || 0,
        priceLKR: Number(item.priceLKR) || 0,
        quantity: Math.floor(Number(item.quantity)),
      }));

    const totalItems = cleanItems.reduce((sum, item) => sum + item.quantity, 0);
    if (totalItems === 0) {
      res.status(400).json({ error: 'Please include at least one item.' });
      return;
    }

    if (totalItems > MAX_ORDER_ITEMS) {
      res.status(400).json({
        error: `Each order quote is limited to ${MAX_ORDER_ITEMS} items maximum. For larger bespoke orders, please use the Custom & What Not inquiry form.`,
      });
      return;
    }

    const subtotalUSD = cleanItems.reduce((sum, item) => sum + item.priceUSD * item.quantity, 0);
    const subtotalLKR = cleanItems.reduce((sum, item) => sum + item.priceLKR * item.quantity, 0);
    const quoteRef = `THC-${Math.floor(100000 + Math.random() * 900000)}`;

    const quoteDoc: QuoteDoc = {
      quoteRef,
      customerId: req.auth?.customerId,
      guestId: req.guestId,
      isGuest: !req.auth?.customerId,
      customer: {
        name: customer.name.trim(),
        email: customer.email.trim().toLowerCase(),
        phone: customer.phone?.trim() || '',
        city: customer.city.trim(),
        address: customer.address?.trim() || '',
      },
      note: note?.trim() || '',
      currency: currency === 'LKR' ? 'LKR' : 'USD',
      items: cleanItems,
      totalItems,
      subtotalUSD,
      subtotalLKR,
      status: 'new',
      emailSent: false,
      createdAt: new Date(),
    };

    const { quotes, carts, customers } = await getCollections();
    await quotes.insertOne(quoteDoc);

    // Keep signed-in customer's saved shipping contact up to date
    if (req.auth?.customerId) {
      await customers.updateOne(
        { id: req.auth.customerId },
        {
          $set: {
            phone: quoteDoc.customer.phone,
            city: quoteDoc.customer.city,
            address: quoteDoc.customer.address,
            updatedAt: new Date(),
          },
        }
      );
      await carts.deleteOne({ ownerKey: `user:${req.auth.customerId}` });
    } else if (req.guestId) {
      await carts.deleteOne({ ownerKey: `guest:${req.guestId}` });
    }

    let emailSent = false;
    try {
      emailSent = await sendQuoteEmails(quoteDoc);
      if (emailSent) {
        await quotes.updateOne({ quoteRef }, { $set: { emailSent: true } });
      }
    } catch (mailErr) {
      console.error('Quote saved in MongoDB, but email send failed:', mailErr);
    }

    res.status(201).json({
      quoteRef,
      emailSent,
      quote: { ...quoteDoc, emailSent },
    });
  } catch (err) {
    console.error('POST /api/quotes failed:', err);
    res.status(500).json({ error: 'Unable to submit your quote request right now.' });
  }
});

router.post('/inquiries', async (req, res) => {
  try {
    const { name, email, message } = req.body as {
      name?: string;
      email?: string;
      message?: string;
    };

    if (!name?.trim() || !email?.trim() || !message?.trim()) {
      res.status(400).json({ error: 'Name, email, and message are required.' });
      return;
    }

    const inquiryRef = `INQ-${Math.floor(100000 + Math.random() * 900000)}`;
    const doc: BespokeInquiryDoc = {
      inquiryRef,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      message: message.trim(),
      emailSent: false,
      createdAt: new Date(),
    };

    const { inquiries } = await getCollections();
    await inquiries.insertOne(doc);

    let emailSent = false;
    try {
      emailSent = await sendBespokeInquiryEmail(doc);
      if (emailSent) {
        await inquiries.updateOne({ inquiryRef }, { $set: { emailSent: true } });
      }
    } catch (mailErr) {
      console.error('Inquiry saved, but email send failed:', mailErr);
    }

    res.status(201).json({ inquiryRef, emailSent });
  } catch (err) {
    console.error('POST /api/inquiries failed:', err);
    res.status(500).json({ error: 'Could not submit inquiry.' });
  }
});

export default router;
