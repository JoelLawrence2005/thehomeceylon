import { useEffect, useState } from 'react';
import { LogOut, Package, User, X } from 'lucide-react';
import {
  ApiCartItem,
  CustomerProfile,
  QuoteSummary,
  fetchMyProfile,
  isBackendConfigured,
  loginCustomer,
  registerCustomer,
  updateMyProfile,
} from '../lib/api';

interface AccountModalProps {
  isOpen: boolean;
  customer: CustomerProfile | null;
  onClose: () => void;
  onAuthSuccess: (token: string, customer: CustomerProfile, mergedCart: ApiCartItem[]) => void;
  onProfileUpdated: (customer: CustomerProfile) => void;
  onLogout: () => void;
}

export function AccountModal({
  isOpen,
  customer,
  onClose,
  onAuthSuccess,
  onProfileUpdated,
  onLogout,
}: AccountModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [quotes, setQuotes] = useState<QuoteSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const backendReady = isBackendConfigured();

  useEffect(() => {
    if (!isOpen || !customer || !backendReady) return;
    setName(customer.name || '');
    setPhone(customer.phone || '');
    setCity(customer.city || '');
    setAddress(customer.address || '');

    fetchMyProfile()
      .then((res) => {
        setQuotes(res.quotes || []);
        onProfileUpdated(res.customer);
      })
      .catch(() => {
        // ignore background refresh error
      });
  }, [isOpen, customer?.id]);

  if (!isOpen) return null;

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await loginCustomer({ email, password });
        onAuthSuccess(res.token, res.customer, res.cart);
        onClose();
      } else {
        const res = await registerCustomer({ name, email, password, phone, city });
        onAuthSuccess(res.token, res.customer, res.cart);
        onClose();
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedNotice(null);
    setLoading(true);
    try {
      const res = await updateMyProfile({ name, phone, city, address });
      onProfileUpdated(res.customer);
      setSavedNotice('Details saved to your account.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Customer account">
      <div className="account-modal" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <User size={20} />
            <h2 className="drawer-title">
              {customer ? `Welcome, ${customer.name.split(' ')[0]}` : 'Customer Account'}
            </h2>
          </div>
          <button type="button" className="close-btn" onClick={onClose} aria-label="Close account modal">
            <X size={18} />
          </button>
        </div>

        <div className="account-modal-body">
          {!backendReady ? (
            <div className="info-callout">
              <strong>Guest Browsing Active</strong>
              <p style={{ margin: '6px 0 0', fontSize: 13 }}>
                Customer sign-in and saved quote history activate as soon as your MongoDB API server
                URL (<code>VITE_API_URL</code>) is connected. Meanwhile, your basket and wishlist
                continue saving seamlessly on this device.
              </p>
            </div>
          ) : customer ? (
            <div style={{ display: 'grid', gap: 22 }}>
              <form onSubmit={handleProfileSave} className="checkout-form" style={{ marginTop: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 22, margin: 0 }}>
                    Saved Delivery Details
                  </h3>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: '7px 14px', fontSize: 11.5 }}
                    onClick={() => {
                      onLogout();
                      onClose();
                    }}
                  >
                    <LogOut size={13} /> Sign Out
                  </button>
                </div>

                <div>
                  <label className="field-label">Full Name</label>
                  <input className="field-input" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label className="field-label">Phone / WhatsApp</label>
                    <input
                      className="field-input"
                      placeholder="+94 77 000 0000"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="field-label">City &amp; Country</label>
                    <input
                      className="field-input"
                      placeholder="Colombo 07, Sri Lanka"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="field-label">Delivery Address</label>
                  <input
                    className="field-input"
                    placeholder="Street address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>
                {error && <p className="form-error">{error}</p>}
                {savedNotice && <p className="form-success">{savedNotice}</p>}
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? 'Saving...' : 'Update Saved Details'}
                </button>
              </form>

              <div style={{ borderTop: '1px solid var(--border-hairline)', paddingTop: 18 }}>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 22, margin: '0 0 12px' }}>
                  Your Quote History
                </h3>
                {quotes.length === 0 ? (
                  <p style={{ fontSize: 13.5, color: 'var(--ink-soft)', margin: 0 }}>
                    No quote requests placed yet under this account.
                  </p>
                ) : (
                  <div style={{ display: 'grid', gap: 10 }}>
                    {quotes.map((q) => (
                      <div key={q.quoteRef} className="quote-history-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, fontSize: 13.5 }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <Package size={14} /> {q.quoteRef}
                          </span>
                          <span style={{ color: 'var(--accent-cinnamon)' }}>
                            {q.currency === 'LKR'
                              ? `LKR ${q.subtotalLKR.toLocaleString('en-US')}`
                              : `$${q.subtotalUSD}`}
                          </span>
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--ink-soft)', marginTop: 4 }}>
                          {q.totalItems} item{q.totalItems === 1 ? '' : 's'} · Status: {q.status} ·{' '}
                          {new Date(q.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div>
              <p style={{ fontSize: 13.5, color: 'var(--ink-muted)', margin: '0 0 16px' }}>
                Sign in or create an account to save your bag across devices and view past quotes—or
                close this window to continue shopping anonymously as a guest.
              </p>

              <div className="account-tabs">
                <button
                  type="button"
                  className={`account-tab ${mode === 'login' ? 'active' : ''}`}
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  className={`account-tab ${mode === 'register' ? 'active' : ''}`}
                  onClick={() => {
                    setMode('register');
                    setError(null);
                  }}
                >
                  Create Account
                </button>
              </div>

              <form onSubmit={handleAuthSubmit} className="checkout-form">
                {mode === 'register' && (
                  <div>
                    <label className="field-label">Full Name</label>
                    <input
                      className="field-input"
                      required
                      placeholder="Nimali Perera"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                )}

                <div>
                  <label className="field-label">Email Address</label>
                  <input
                    className="field-input"
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div>
                  <label className="field-label">Password</label>
                  <input
                    className="field-input"
                    type="password"
                    required
                    minLength={6}
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>

                {mode === 'register' && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div>
                      <label className="field-label">Phone / WhatsApp (Optional)</label>
                      <input
                        className="field-input"
                        placeholder="+94 77 ..."
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="field-label">City (Optional)</label>
                      <input
                        className="field-input"
                        placeholder="Colombo"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                      />
                    </div>
                  </div>
                )}

                {error && <p className="form-error">{error}</p>}

                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading
                    ? 'Please wait...'
                    : mode === 'login'
                      ? 'Sign In & Sync Bag'
                      : 'Create Account & Sync Bag'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
