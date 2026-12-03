import { useEffect, useState } from 'react';
import { X, MapPin, Ruler, Sparkles } from 'lucide-react';
import { Currency, Product, formatPrice } from '../data/products';

interface ProductModalProps {
  product: Product;
  initialColorIdx: number;
  currency: Currency;
  onClose: () => void;
  onAddToCart: (product: Product, colorwayName: string) => void;
}

export function ProductModal({
  product,
  initialColorIdx,
  currency,
  onClose,
  onAddToCart,
}: ProductModalProps) {
  const [colorIdx, setColorIdx] = useState(initialColorIdx);
  const activeColorway = product.colorways[colorIdx] ?? product.colorways[0];

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={product.name}>
      <div className="product-modal" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="close-btn modal-close-abs"
          onClick={onClose}
          aria-label="Close product details"
        >
          <X size={18} />
        </button>

        <div className="modal-media">
          <img src={product.image} alt={product.name} />
        </div>

        <div className="modal-details">
          <p className="section-eyebrow" style={{ marginBottom: 6 }}>
            {product.category}
          </p>
          <h2 className="section-title" style={{ fontSize: 34, marginBottom: 6 }}>
            {product.name}
          </h2>
          <p style={{ fontSize: 18, fontWeight: 600, margin: '0 0 14px', color: 'var(--accent-cinnamon)' }}>
            {formatPrice(product, currency)}
          </p>
          <p style={{ margin: '0 0 16px', color: 'var(--ink-muted)', fontSize: 14.5, lineHeight: 1.65 }}>
            {product.description}
          </p>

          <div style={{ marginBottom: 14 }}>
            <span style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Colorway: {activeColorway.name}
            </span>
            <div className="product-swatches" style={{ marginBottom: 0 }}>
              {product.colorways.map((colorway, idx) => (
                <button
                  key={colorway.name}
                  type="button"
                  className={`swatch-dot ${idx === colorIdx ? 'active' : ''}`}
                  style={{ backgroundColor: colorway.hex, width: 22, height: 22 }}
                  onClick={() => setColorIdx(idx)}
                  aria-label={`Select ${colorway.name}`}
                />
              ))}
            </div>
          </div>

          <div className="detail-tags">
            {product.materials.map((mat) => (
              <span key={mat} className="detail-tag">
                {mat}
              </span>
            ))}
          </div>

          <div className="detail-specs">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Ruler size={15} />
              <span>
                <strong>Dimensions:</strong> {product.dimensions}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <MapPin size={15} />
              <span>
                <strong>Origin:</strong> {product.craftRegion}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sparkles size={15} />
              <span>
                <strong>Care:</strong> {product.careNote}
              </span>
            </div>
          </div>

          <div style={{ marginTop: 22 }}>
            <button
              type="button"
              className="btn-primary"
              style={{ width: '100%' }}
              onClick={() => {
                onAddToCart(product, activeColorway.name);
                onClose();
              }}
            >
              Add to Shopping Bag — {formatPrice(product, currency)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
