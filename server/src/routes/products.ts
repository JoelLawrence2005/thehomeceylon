import { Router } from 'express';
import { getCollections } from '../db.js';
import { requireAdminPasscode } from '../middleware/auth.js';
import { ProductCategory, ProductDoc } from '../models/types.js';

const router = Router();

const VALID_CATEGORIES: ProductCategory[] = [
  'Totes & Market',
  'Crossbody & Slings',
  'Bucket & Evening',
  'Pouches & What Not',
];

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `piece-${Date.now()}`;
}

router.get('/', async (_req, res) => {
  try {
    const { products } = await getCollections();
    const list = await products.find({}).sort({ sortOrder: 1, createdAt: 1 }).toArray();
    res.json({ products: list });
  } catch (err) {
    console.error('GET /api/products failed:', err);
    res.status(500).json({ error: 'Unable to load products from database.' });
  }
});

router.post('/verify-admin', requireAdminPasscode, (_req, res) => {
  res.json({ ok: true });
});

router.post('/', requireAdminPasscode, async (req, res) => {
  try {
    const { products } = await getCollections();
    const body = req.body as Partial<ProductDoc>;

    if (!body.name?.trim() || !body.image?.trim() || body.priceUSD == null || body.priceLKR == null) {
      res.status(400).json({ error: 'Name, image, USD price, and LKR price are required.' });
      return;
    }

    const category = VALID_CATEGORIES.includes(body.category as ProductCategory)
      ? (body.category as ProductCategory)
      : 'Pouches & What Not';

    const baseId = body.id?.trim() ? slugify(body.id) : slugify(body.name);
    const existing = await products.findOne({ id: baseId });
    const id = existing ? `${baseId}-${Date.now().toString().slice(-4)}` : baseId;
    const now = new Date();

    const newProduct: ProductDoc = {
      id,
      name: body.name.trim(),
      subtitle: body.subtitle?.trim() || 'Handmade in Sri Lanka',
      category,
      priceUSD: Number(body.priceUSD),
      priceLKR: Number(body.priceLKR),
      image: body.image.trim(),
      galleryImages: Array.isArray(body.galleryImages) ? body.galleryImages : undefined,
      badge: body.badge?.trim() || undefined,
      dimensions: body.dimensions?.trim() || 'Made to studio dimensions',
      materials:
        Array.isArray(body.materials) && body.materials.length > 0
          ? body.materials.map((m) => String(m).trim()).filter(Boolean)
          : ['Natural Ceylon Fibers'],
      craftRegion: body.craftRegion?.trim() || 'Handmade in Sri Lanka',
      description: body.description?.trim() || 'Small-batch handmade piece crafted in Sri Lanka.',
      careNote: body.careNote?.trim() || 'Handle gently and store in a dry cotton dust bag.',
      colorways:
        Array.isArray(body.colorways) && body.colorways.length > 0
          ? body.colorways
          : [{ name: 'Natural Finish', hex: '#D8CBB8' }],
      inStock: body.inStock !== false,
      sortOrder: typeof body.sortOrder === 'number' ? body.sortOrder : 100,
      createdAt: now,
      updatedAt: now,
    };

    await products.insertOne(newProduct);
    res.status(201).json({ product: newProduct });
  } catch (err) {
    console.error('POST /api/products failed:', err);
    res.status(500).json({ error: 'Failed to create product.' });
  }
});

router.put('/:id', requireAdminPasscode, async (req, res) => {
  try {
    const { products } = await getCollections();
    const id = String(req.params.id);
    const body = req.body as Partial<ProductDoc>;

    const existing = await products.findOne({ id });
    if (!existing) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const updated: Partial<ProductDoc> = {
      name: body.name !== undefined ? body.name.trim() : existing.name,
      subtitle: body.subtitle !== undefined ? body.subtitle.trim() : existing.subtitle,
      category:
        body.category && VALID_CATEGORIES.includes(body.category)
          ? body.category
          : existing.category,
      priceUSD: body.priceUSD !== undefined ? Number(body.priceUSD) : existing.priceUSD,
      priceLKR: body.priceLKR !== undefined ? Number(body.priceLKR) : existing.priceLKR,
      image: body.image !== undefined ? body.image.trim() : existing.image,
      badge: body.badge !== undefined ? body.badge.trim() || undefined : existing.badge,
      dimensions: body.dimensions !== undefined ? body.dimensions.trim() : existing.dimensions,
      materials:
        Array.isArray(body.materials) && body.materials.length > 0
          ? body.materials.map((m) => String(m).trim()).filter(Boolean)
          : existing.materials,
      craftRegion: body.craftRegion !== undefined ? body.craftRegion.trim() : existing.craftRegion,
      description: body.description !== undefined ? body.description.trim() : existing.description,
      careNote: body.careNote !== undefined ? body.careNote.trim() : existing.careNote,
      colorways:
        Array.isArray(body.colorways) && body.colorways.length > 0
          ? body.colorways
          : existing.colorways,
      inStock: body.inStock !== undefined ? Boolean(body.inStock) : existing.inStock,
      updatedAt: new Date(),
    };

    await products.updateOne({ id }, { $set: updated });
    const saved = await products.findOne({ id });
    res.json({ product: saved });
  } catch (err) {
    console.error('PUT /api/products/:id failed:', err);
    res.status(500).json({ error: 'Failed to update product.' });
  }
});

router.delete('/:id', requireAdminPasscode, async (req, res) => {
  try {
    const { products } = await getCollections();
    const id = String(req.params.id);
    const result = await products.deleteOne({ id });
    if (result.deletedCount === 0) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ deleted: true, id });
  } catch (err) {
    console.error('DELETE /api/products/:id failed:', err);
    res.status(500).json({ error: 'Failed to delete product.' });
  }
});

export default router;
