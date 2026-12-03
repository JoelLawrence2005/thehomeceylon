import { useState } from 'react';
import { Heart } from 'lucide-react';
import { Currency, Product, formatPrice } from '../data/products';

interface ProductCardProps {
  product: Product;
  currency: Currency;
  isSaved: boolean;
  onToggleSave: (productId: string) => void;
  onAddToCart: (product: Product, colorwayName: string) => void;
  onOpenQuickView: (product: Product, colorwayIndex: number) => void;
}

export function ProductCard({
  product,
  currency,
  isSaved,
  onToggleSave,
  onAddToCart,
  onOpenQuickView,
}: ProductCardProps) {
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const activeColorway = product.colorways[selectedColorIdx] ?? product.colorways[0];

  return (
    <article className="product-card">
      <div
        className="product-media"
        onClick={() => onOpenQuickView(product, selectedColorIdx)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenQuickView(product, selectedColorIdx);
          }
        }}
        aria-label={`View details for ${product.name}`}
      >
        <img src={product.image} alt={`${product.name} — ${product.subtitle}`} loading="lazy" />
        {product.badge && <span className="product-badge">{product.badge}</span>}
        <button
          type="button"
          className={`wishlist-btn ${isSaved ? 'saved' : ''}`}
          aria-label={isSaved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave(product.id);
          }}
        >
          <Heart size={16} fill={isSaved ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="product-body">
        <div className="product-meta-row">
          <span className="product-category">{product.category}</span>
          <span className="product-price">{formatPrice(product, currency)}</span>
        </div>

        <h3 className="product-title" onClick={() => onOpenQuickView(product, selectedColorIdx)}>
          {product.name}
        </h3>
        <p className="product-subtitle">{product.subtitle}</p>

        <div className="product-swatches" role="group" aria-label={`Colorways for ${product.name}`}>
          {product.colorways.map((colorway, idx) => (
            <button
              key={colorway.name}
              type="button"
              className={`swatch-dot ${idx === selectedColorIdx ? 'active' : ''}`}
              style={{ backgroundColor: colorway.hex }}
              title={colorway.name}
              aria-label={`Select colorway ${colorway.name}`}
              onClick={() => setSelectedColorIdx(idx)}
            />
          ))}
          <span className="swatch-name">{activeColorway.name}</span>
        </div>

        <div className="product-actions">
          <button
            type="button"
            className="btn-add-cart"
            onClick={() => onAddToCart(product, activeColorway.name)}
          >
            Add to Bag
          </button>
          <button
            type="button"
            className="btn-quick-view"
            onClick={() => onOpenQuickView(product, selectedColorIdx)}
          >
            Details
          </button>
        </div>
      </div>
    </article>
  );
}
