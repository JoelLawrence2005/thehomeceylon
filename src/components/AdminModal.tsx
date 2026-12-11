import { useState } from 'react';
import { Lock, Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { CATEGORIES, Product } from '../data/products';
import {
  createRemoteProduct,
  deleteRemoteProduct,
  isBackendConfigured,
  updateRemoteProduct,
  verifyAdminPasscode,
} from '../lib/api';

interface AdminModalProps {
  isOpen: boolean;
  products: Product[];
  onClose: () => void;
  onProductsChanged: (products: Product[]) => void;
}

const EDITABLE_CATEGORIES = CATEGORIES.filter((c) => c !== 'All') as Exclude<
  (typeof CATEGORIES)[number],
  'All'
>[];

export function AdminModal({ isOpen, products, onClose, onProductsChanged }: AdminModalProps) {
  const [passcode, setPasscode] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Form fields
  const [name, setName] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [category, setCategory] = useState<Product['category']>('Totes & Market');
  const [priceUSD, setPriceUSD] = useState('50');
  const [priceLKR, setPriceLKR] = useState('15000');
  const [image, setImage] = useState('');
  const [badge, setBadge] = useState('');
  const [dimensions, setDimensions] = useState('');
  const [materialsText, setMaterialsText] = useState('Handwoven Cane, Ceylon Cotton');
  const [description, setDescription] = useState('');
  const [careNote, setCareNote] = useState('');
  const [colorwayName, setColorwayName] = useState('Natural Ecru');
  const [colorwayHex, setColorwayHex] = useState('#D8CBB8');
  const [inStock, setInStock] = useState(true);

  if (!isOpen) return null;

  const backendReady = isBackendConfigured();

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setSubtitle('');
    setCategory('Totes & Market');
    setPriceUSD('50');
    setPriceLKR('15000');
    setImage('');
    setBadge('');
    setDimensions('');
    setMaterialsText('Handwoven Cane, Ceylon Cotton');
    setDescription('');
    setCareNote('');
    setColorwayName('Natural Ecru');
    setColorwayHex('#D8CBB8');
    setInStock(true);
    setShowForm(false);
  };

  const openForEdit = (p: Product) => {
    setEditingId(p.id);
    setName(p.name);
    setSubtitle(p.subtitle);
    setCategory(p.category);
    setPriceUSD(String(p.priceUSD));
    setPriceLKR(String(p.priceLKR));
    setImage(p.image);
    setBadge(p.badge || '');
    setDimensions(p.dimensions);
    setMaterialsText(p.materials.join(', '));
    setDescription(p.description);
    setCareNote(p.careNote);
    setColorwayName(p.colorways[0]?.name || 'Natural');
    setColorwayHex(p.colorways[0]?.hex || '#D8CBB8');
    setInStock(p.inStock);
    setShowForm(true);
    setError(null);
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await verifyAdminPasscode(passcode);
      setUnlocked(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.8 * 1024 * 1024) {
      setError('Please pick an image under 1.8 MB (or paste an image URL).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const payload: Omit<Product, 'id'> = {
        name,
        subtitle: subtitle || 'Handmade in Sri Lanka',
        category,
        priceUSD: Number(priceUSD),
        priceLKR: Number(priceLKR),
        image: image || 'images/product-kandy-tote.svg',
        badge: badge || undefined,
        dimensions: dimensions || 'Handmade Studio Dimensions',
        materials: materialsText
          .split(',')
          .map((m) => m.trim())
          .filter(Boolean),
        craftRegion: 'Handmade in Sri Lanka',
        description: description || 'Small-batch handmade piece crafted in Sri Lanka.',
        careNote: careNote || 'Store in a dry cotton dust bag.',
        colorways: [{ name: colorwayName || 'Natural', hex: colorwayHex || '#D8CBB8' }],
        inStock,
      };

      if (editingId) {
        const updated = await updateRemoteProduct(passcode, editingId, payload);
        onProductsChanged(products.map((p) => (p.id === editingId ? updated : p)));
      } else {
        const created = await createRemoteProduct(passcode, payload);
        onProductsChanged([...products, created]);
      }
      resetForm();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!window.confirm(`Delete "${title}" from the live catalogue?`)) return;
    setError(null);
    setBusy(true);
    try {
      await deleteRemoteProduct(passcode, id);
      onProductsChanged(products.filter((p) => p.id !== id));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Studio catalogue manager">
      <div className="account-modal" style={{ width: 'min(740px, 100%)' }} onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Lock size={18} />
            <h2 className="drawer-title">Studio Catalogue Manager</h2>
          </div>
          <button type="button" className="close-btn" onClick={onClose} aria-label="Close studio manager">
            <X size={18} />
          </button>
        </div>

        <div className="account-modal-body">
          {!backendReady ? (
            <div className="info-callout">
              <strong>MongoDB API Not Connected Yet</strong>
              <p style={{ margin: '6px 0 0', fontSize: 13 }}>
                Once you deploy the `server/` API with your MongoDB Atlas connection string and set{' '}
                <code>VITE_API_URL</code>, you can add, edit, or delete products here or directly inside
                MongoDB Atlas.
              </p>
            </div>
          ) : !unlocked ? (
            <form onSubmit={handleUnlock} className="checkout-form" style={{ marginTop: 0 }}>
              <p style={{ fontSize: 13.5, color: 'var(--ink-muted)', margin: 0 }}>
                Enter your Studio Passcode (`ADMIN_PASSCODE`) to add, edit, or remove products in MongoDB.
              </p>
              <div>
                <label className="field-label">Studio Passcode</label>
                <input
                  type="password"
                  className="field-input"
                  required
                  placeholder="Enter passcode"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                />
              </div>
              {error && <p className="form-error">{error}</p>}
              <button type="submit" className="btn-primary" disabled={busy}>
                {busy ? 'Verifying...' : 'Unlock Catalogue'}
              </button>
            </form>
          ) : showForm ? (
            <form onSubmit={handleSaveProduct} className="checkout-form" style={{ marginTop: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 24, margin: 0 }}>
                  {editingId ? 'Edit Product' : 'Add New Product'}
                </h3>
                <button type="button" className="btn-secondary" style={{ padding: '6px 14px' }} onClick={resetForm}>
                  Cancel
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="field-label">Product Name</label>
                  <input className="field-input" required value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div>
                  <label className="field-label">Category</label>
                  <select
                    className="field-input"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as Product['category'])}
                  >
                    {EDITABLE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="field-label">Subtitle</label>
                <input
                  className="field-input"
                  placeholder="Handwoven Rattan & Raw Cotton"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <div>
                  <label className="field-label">Price (USD)</label>
                  <input
                    className="field-input"
                    type="number"
                    min="1"
                    required
                    value={priceUSD}
                    onChange={(e) => setPriceUSD(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label">Price (LKR)</label>
                  <input
                    className="field-input"
                    type="number"
                    min="1"
                    required
                    value={priceLKR}
                    onChange={(e) => setPriceLKR(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label">Badge (Optional)</label>
                  <input
                    className="field-input"
                    placeholder="New Drop / Small Batch"
                    value={badge}
                    onChange={(e) => setBadge(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="field-label">Product Image URL or Upload File</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    className="field-input"
                    required
                    placeholder="https://... or upload image file"
                    value={image}
                    onChange={(e) => setImage(e.target.value)}
                  />
                  <label
                    className="btn-secondary"
                    style={{ padding: '8px 14px', whiteSpace: 'nowrap', cursor: 'pointer', fontSize: 12 }}
                  >
                    <Upload size={14} /> Upload
                    <input type="file" accept="image/*" hidden onChange={handleImageUpload} />
                  </label>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 80px', gap: 10 }}>
                <div>
                  <label className="field-label">Dimensions</label>
                  <input
                    className="field-input"
                    placeholder="35 × 30 × 12 cm"
                    value={dimensions}
                    onChange={(e) => setDimensions(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label">Primary Colorway Name</label>
                  <input
                    className="field-input"
                    value={colorwayName}
                    onChange={(e) => setColorwayName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label">Color</label>
                  <input
                    type="color"
                    className="field-input"
                    style={{ height: 40, padding: 4 }}
                    value={colorwayHex}
                    onChange={(e) => setColorwayHex(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="field-label">Materials (comma-separated)</label>
                <input
                  className="field-input"
                  value={materialsText}
                  onChange={(e) => setMaterialsText(e.target.value)}
                />
              </div>

              <div>
                <label className="field-label">Description</label>
                <textarea
                  rows={3}
                  className="field-input"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5 }}>
                <input type="checkbox" checked={inStock} onChange={(e) => setInStock(e.target.checked)} />
                Available for quote requests (In Stock)
              </label>

              {error && <p className="form-error">{error}</p>}
              <button type="submit" className="btn-primary" disabled={busy}>
                {busy ? 'Saving to MongoDB...' : editingId ? 'Save Changes' : 'Create Product'}
              </button>
            </form>
          ) : (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-muted)' }}>
                  {products.length} piece{products.length === 1 ? '' : 's'} in MongoDB catalogue
                </p>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ padding: '9px 18px', fontSize: 12 }}
                  onClick={() => {
                    resetForm();
                    setShowForm(true);
                  }}
                >
                  <Plus size={14} /> Add Product
                </button>
              </div>

              {error && <p className="form-error">{error}</p>}

              <div style={{ display: 'grid', gap: 10 }}>
                {products.map((p) => (
                  <div key={p.id} className="admin-product-row">
                    <img src={p.image} alt={p.name} className="admin-thumb" />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <strong style={{ fontFamily: 'var(--font-display)', fontSize: 19 }}>{p.name}</strong>
                      <div style={{ fontSize: 12, color: 'var(--ink-soft)' }}>
                        {p.category} · ${p.priceUSD} / LKR {p.priceLKR.toLocaleString('en-US')}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="close-btn"
                        title="Edit product"
                        onClick={() => openForEdit(p)}
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        className="close-btn"
                        title="Delete product"
                        onClick={() => handleDelete(p.id, p.name)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
