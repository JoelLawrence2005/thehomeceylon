import { useEffect, useState } from 'react';
import { X, User, ShieldCheck } from 'lucide-react';
import { apiUrl, AuthUser, StoredCartItem } from '../api';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  guestCart: StoredCartItem[];
  guestWishlist: string[];
  onAuthSuccess: (token: string, user: AuthUser) => void;
}

export function AuthModal({
  isOpen,
  onClose,
  guestCart,
  guestWishlist,
  onAuthSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        mode === 'login'
          ? { email, password, guestCart, guestWishlist }
          : { name, email, password, phone, shippingCity, guestCart, guestWishlist };

      const res = await fetch(apiUrl(endpoint), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed.');
      }

      onAuthSuccess(data.token, data.user);
      setName('');
      setEmail('');
      setPassword('');
      setPhone('');
      setShippingCity('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Customer account sign in"
    >
      <div className="auth-modal" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="close-btn modal-close-abs"
          onClick={onClose}
          aria-label="Close account modal"
        >
          <X size={18} />
        </button>

        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: '50%',
              background: 'var(--bg-travertine)',
              border: '1px solid var(--border-hairline)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent-cinnamon)',
              marginBottom: 10,
            }}
          >
            <User size={20} />
          </div>
          <p className="section-eyebrow" style={{ marginBottom: 4 }}>
            the home ceylon
          </p>
          <h2 className="section-title" style={{ fontSize: 30 }}>
            {mode === 'login' ? 'Welcome Back' : 'Create an Account'}
          </h2>
          <p style={{ fontSize: 13, color: 'var(--ink-muted)', margin: '6px 0 0' }}>
            {mode === 'login'
              ? 'Sign in to sync your saved bag, wishlist, and order preferences.'
              : 'Save your basket across devices and pre-fill future order requests.'}
          </p>
        </div>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError(null);
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setError(null);
            }}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="checkout-form" style={{ marginTop: 14 }}>
          {mode === 'register' && (
            <div>
              <label className="field-label" htmlFor="auth-name">
                Full Name
              </label>
              <input
                id="auth-name"
                className="field-input"
                required
                placeholder="Nimali Perera"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          )}

          <div>
            <label className="field-label" htmlFor="auth-email">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              className="field-input"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="field-label" htmlFor="auth-password">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              className="field-input"
              required
              minLength={6}
              placeholder={mode === 'register' ? 'At least 6 characters' : '••••••••'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {mode === 'register' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label className="field-label" htmlFor="auth-phone">
                  Phone / WhatsApp
                </label>
                <input
                  id="auth-phone"
                  className="field-input"
                  placeholder="+94 77 123 4567"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label" htmlFor="auth-city">
                  Default City
                </label>
                <input
                  id="auth-city"
                  className="field-input"
                  placeholder="Colombo 07"
                  value={shippingCity}
                  onChange={(e) => setShippingCity(e.target.value)}
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            className="btn-primary"
            disabled={loading}
            style={{ width: '100%', marginTop: 6 }}
          >
            {loading
              ? mode === 'login'
                ? 'Signing In...'
                : 'Creating Account...'
              : mode === 'login'
              ? 'Sign In & Sync Bag'
              : 'Create Account'}
          </button>
        </form>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            marginTop: 16,
            fontSize: 12,
            color: 'var(--ink-soft)',
          }}
        >
          <ShieldCheck size={14} style={{ color: 'var(--accent-tea)' }} />
          <span>Guest checkout is always available without an account.</span>
        </div>
      </div>
    </div>
  );
}
