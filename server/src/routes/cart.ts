import { Router } from 'express';
import { getCollections } from '../db.js';
import { AuthedRequest } from '../middleware/auth.js';
import { CartItemDoc, MAX_ORDER_ITEMS } from '../models/types.js';

const router = Router();

function getOwnerKey(req: AuthedRequest): { ownerKey: string; customerId?: string; guestId?: string } | null {
  if (req.auth?.customerId) {
    return { ownerKey: `user:${req.auth.customerId}`, customerId: req.auth.customerId };
  }
  if (req.guestId) {
    return { ownerKey: `guest:${req.guestId}`, guestId: req.guestId };
  }
  return null;
}

router.get('/', async (req: AuthedRequest, res) => {
  try {
    const owner = getOwnerKey(req);
    if (!owner) {
      res.json({ items: [] });
      return;
    }

    const { carts } = await getCollections();
    const doc = await carts.findOne({ ownerKey: owner.ownerKey });
    res.json({ items: doc?.items || [] });
  } catch (err) {
    console.error('GET /api/cart failed:', err);
    res.status(500).json({ error: 'Failed to load basket.' });
  }
});

router.put('/', async (req: AuthedRequest, res) => {
  try {
    const owner = getOwnerKey(req);
    if (!owner) {
      res.status(400).json({ error: 'Missing customer or guest session identifier.' });
      return;
    }

    const rawItems = Array.isArray(req.body?.items) ? (req.body.items as CartItemDoc[]) : [];
    const totalCount = rawItems.reduce((sum, item) => sum + Math.max(0, Number(item.quantity) || 0), 0);

    if (totalCount > MAX_ORDER_ITEMS) {
      res.status(400).json({
        error: `Orders are limited to ${MAX_ORDER_ITEMS} items maximum. For larger quantities, please send a Custom & What Not inquiry.`,
      });
      return;
    }

    const sanitized: CartItemDoc[] = rawItems
      .filter((item) => item.productId && item.quantity > 0)
      .map((item) => ({
        productId: String(item.productId),
        name: String(item.name || ''),
        image: String(item.image || ''),
        colorway: String(item.colorway || 'Standard'),
        priceUSD: Number(item.priceUSD) || 0,
        priceLKR: Number(item.priceLKR) || 0,
        quantity: Math.floor(Number(item.quantity)),
      }));

    const { carts } = await getCollections();
    await carts.updateOne(
      { ownerKey: owner.ownerKey },
      {
        $set: {
          ownerKey: owner.ownerKey,
          customerId: owner.customerId,
          guestId: owner.guestId,
          items: sanitized,
          updatedAt: new Date(),
        },
      },
      { upsert: true }
    );

    res.json({ items: sanitized, totalItems: totalCount });
  } catch (err) {
    console.error('PUT /api/cart failed:', err);
    res.status(500).json({ error: 'Failed to save basket.' });
  }
});

export default router;
