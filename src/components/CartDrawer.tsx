import { useState } from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X, CheckCircle2 } from 'lucide-react';
import { Currency, Product, formatAmount, formatPrice } from '../data/products';

export interface CartItem {
  product: Product;
  colorway: string;
  quantity: number;
}

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  currency: Currency;
  onClose: () => void;
  onUpdateQty: (productId: string, colorway: string, delta: number) => void;
  onRemoveItem: (productId: string, colorway: string) => void;
  onClearCart: () => void;
}

export function CartDrawer({
  isOpen,
  items,
  currency,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}: CartDrawerProps) {
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [orderNote, setOrderNote] = useState('');
  const [orderSubmitted, setOrderSubmitted] = useState(false);
  const [orderRef, setOrderRef] = useState('');

  if (!isOpen) return null;

  const subtotalUSD = items.reduce((sum, item) => sum + item.product.priceUSD * item.quantity, 0);
  const subtotalLKR = items.reduce((sum, item) => sum + item.product.priceLKR * item.quantity, 0);

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ref = `THC-${Math.floor(100000 + Math.random() * 900000)}`;
    setOrderRef(ref);
    setOrderSubmitted(true);
    onClearCart();
  };

  const resetAndClose = () => {
    setOrderSubmitted(false);
    setCheckoutOpen(false);
    setCustomerName('');
    setCustomerEmail('');
    setShippingCity('');
    setOrderNote('');
    onClose();
  };

  return (
    <div className="overlay-backdrop" onClick={resetAndClose} role="dialog" aria-modal="true" aria-label="Shopping bag">
      <aside className="cart-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <h2 className="drawer-title">Your Bag</h2>
          <button type="button" className="close-btn" onClick={resetAndClose} aria-label="Close shopping bag">
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          {orderSubmitted ? (
            <div className="cart-empty" style={{ paddingTop: 40 }}>
              <CheckCircle2 size={46} style={{ color: 'var(--accent-tea)', margin: '0 auto 14px' }} />
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 28, margin: '0 0 8px' }}>
                Bohoma Isthuthi — Order Reserved
              </h3>
              <p style={{ fontSize: 14, color: 'var(--ink-muted)', marginBottom: 18 }}>
                Thank you, <strong>{customerName}</strong>. Your handmade pieces are reserved under reference{' '}
                <strong>{orderRef}</strong>. Our Colombo studio will email payment &amp; courier details to{' '}
                <strong>{customerEmail}</strong>.
              </p>
              <button type="button" className="btn-primary" onClick={resetAndClose}>
                Continue Browsing
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="cart-empty">
              <ShoppingBag size={36} style={{ opacity: 0.38, margin: '0 auto 14px' }} />
              <p style={{ fontFamily: 'var(--font-display)', fontSize: 22, margin: '0 0 6px', color: 'var(--ink-espresso)' }}>
                Your bag is currently empty
              </p>
              <p style={{ fontSize: 13.5, margin: '0 0 22px' }}>
                Explore our small-batch woven bags, handloom crossbodies, and island objects.
              </p>
              <button type="button" className="btn-secondary" onClick={resetAndClose}>
                Explore Collection
              </button>
            </div>
          ) : checkoutOpen ? (
            <form className="checkout-form" onSubmit={handleCheckoutSubmit}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 23, margin: 0 }}>
                  Reserve &amp; Delivery Details
                </h3>
                <button
                  type="button"
                  onClick={() => setCheckoutOpen(false)}
                  style={{
                    background: 'none',
                    border: 'none',
                    fontSize: 12.5,
                    textDecoration: 'underline',
                    cursor: 'pointer',
                    color: 'var(--accent-cinnamon)',
                  }}
                >
                  Back to Bag
                </button>
              </div>
              <p style={{ fontSize: 12.5, color: 'var(--ink-muted)', margin: '0 0 8px' }}>
                Island-wide courier in Sri Lanka &amp; DHL Express worldwide. No upfront card required—confirm via studio invoice.
              </p>

              <div>
                <label className="field-label" htmlFor="checkout-name">Full Name</label>
                <input
                  id="checkout-name"
                  className="field-input"
                  required
                  placeholder="Nimali Perera"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
              </div>

              <div>
                <label className="field-label" htmlFor="checkout-email">Email Address</label>
                <input
                  id="checkout-email"
                  type="email"
                  className="field-input"
                  required
                  placeholder="you@example.com"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                />
              </div>

              <div>
                <label className="field-label" htmlFor="checkout-city">City &amp; Country</label>
                <input
                  id="checkout-city"
                  className="field-input"
                  required
                  placeholder="Colombo 07, Sri Lanka"
                  value={shippingCity}
                  onChange={(e) => setShippingCity(e.target.value)}
                />
              </div>

              <div>
                <label className="field-label" htmlFor="checkout-note">Gift Note or Monogram Request (Optional)</label>
                <textarea
                  id="checkout-note"
                  rows={3}
                  className="field-input"
                  placeholder="Handwritten gift card or brass tag initials..."
                  value={orderNote}
                  onChange={(e) => setOrderNote(e.target.value)}
                />
              </div>

              <button type="submit" className="btn-primary" style={{ marginTop: 8, width: '100%' }}>
                Confirm Order Request ({formatAmount(subtotalUSD, subtotalLKR, currency)})
              </button>
            </form>
          ) : (
            <div>
              {items.map((item) => (
                <div className="cart-item" key={`${item.product.id}-${item.colorway}`}>
                  <img className="cart-item-img" src={item.product.image} alt={item.product.name} />
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <strong style={{ fontFamily: 'var(--font-display)', fontSize: 19, lineHeight: 1.15 }}>
                        {item.product.name}
                      </strong>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.product.id, item.colorway)}
                        aria-label={`Remove ${item.product.name}`}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-soft)', padding: 2 }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--ink-soft)', marginTop: 2 }}>{item.colorway}</div>
                    <div className="cart-qty-row">
                      <div className="qty-stepper">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => onUpdateQty(item.product.id, item.colorway, -1)}
                        >
                          <Minus size={13} />
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => onUpdateQty(item.product.id, item.colorway, 1)}
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                      <strong style={{ fontSize: 14 }}>
                        {formatPrice(
                          {
                            priceUSD: item.product.priceUSD * item.quantity,
                            priceLKR: item.product.priceLKR * item.quantity,
                          },
                          currency
                        )}
                      </strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {items.length > 0 && !checkoutOpen && !orderSubmitted && (
          <div className="drawer-footer">
            <div className="subtotal-row">
              <span style={{ fontSize: 13.5, color: 'var(--ink-muted)' }}>Subtotal</span>
              <strong style={{ fontSize: 19, fontFamily: 'var(--font-display)' }}>
                {formatAmount(subtotalUSD, subtotalLKR, currency)}
              </strong>
            </div>
            <p className="shipping-note">
              Complimentary cotton dust bag included · Free Colombo delivery over {currency === 'LKR' ? 'LKR 15,000' : '$50'}.
            </p>
            <button type="button" className="btn-primary" style={{ width: '100%' }} onClick={() => setCheckoutOpen(true)}>
              Proceed to Order Request
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
