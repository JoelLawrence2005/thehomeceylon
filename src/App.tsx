import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Globe,
  Heart,
  Leaf,
  LogOut,
  Menu,
  Search,
  ShoppingBag,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react';
import {
  CATEGORIES,
  Category,
  Currency,
  PRODUCTS,
  Product,
} from './data/products';
import { ProductCard } from './components/ProductCard';
import { ProductModal } from './components/ProductModal';
import { CartDrawer, CartItem } from './components/CartDrawer';
import { AuthModal } from './components/AuthModal';
import { apiUrl, AuthUser, StoredCartItem } from './api';

type SortOption = 'featured' | 'price-asc' | 'price-desc';

const MAX_ORDER_ITEMS = 10;
const STORAGE_CART_KEY = 'thehomeceylon_cart_v1';
const STORAGE_WISHLIST_KEY = 'thehomeceylon_wishlist_v1';
const STORAGE_TOKEN_KEY = 'thehomeceylon_token_v1';
const STORAGE_USER_KEY = 'thehomeceylon_user_v1';

function hydrateCart(stored: StoredCartItem[], catalog: Product[]): CartItem[] {
  const hydrated: CartItem[] = [];
  for (const item of stored) {
    const product = catalog.find((p) => p.id === item.productId);
    if (product && item.quantity > 0) {
      hydrated.push({
        product,
        colorway: item.colorway,
        quantity: item.quantity,
      });
    }
  }
  return hydrated;
}

function dehydrateCart(items: CartItem[]): StoredCartItem[] {
  return items.map((item) => ({
    productId: item.product.id,
    colorway: item.colorway,
    quantity: item.quantity,
  }));
}

export function App() {
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [currency, setCurrency] = useState<Currency>('USD');
  const [selectedCategory, setSelectedCategory] = useState<Category>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [showSavedOnly, setShowSavedOnly] = useState(false);

  const [authToken, setAuthToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_TOKEN_KEY);
    } catch {
      return null;
    }
  });

  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_USER_KEY);
      return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  });

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_CART_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as CartItem[];
      if (!Array.isArray(parsed)) return [];
      let remaining = MAX_ORDER_ITEMS;
      const clamped: CartItem[] = [];
      for (const item of parsed) {
        if (!item?.product?.id || !item.colorway || remaining <= 0) continue;
        const qty = Math.min(Math.max(1, Number(item.quantity) || 1), remaining);
        clamped.push({ ...item, quantity: qty });
        remaining -= qty;
      }
      return clamped;
    } catch {
      return [];
    }
  });

  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_WISHLIST_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [cartOpen, setCartOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [modalState, setModalState] = useState<{ product: Product; colorIdx: number } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Bespoke inquiry form state
  const [bespokeName, setBespokeName] = useState('');
  const [bespokeEmail, setBespokeEmail] = useState('');
  const [bespokeMessage, setBespokeMessage] = useState('');
  const [bespokeSent, setBespokeSent] = useState(false);
  const [bespokeSending, setBespokeSending] = useState(false);

  // Newsletter state
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterJoined, setNewsletterJoined] = useState(false);

  const skipNextSyncRef = useRef(false);

  // Load live catalogue from MongoDB backend (falls back gracefully to local PRODUCTS)
  useEffect(() => {
    fetch(apiUrl('/api/products'))
      .then((res) => (res.ok ? res.json() : null))
      .then((data: Product[] | null) => {
        if (Array.isArray(data) && data.length > 0) {
          setProducts(data);
        }
      })
      .catch(() => {
        // Offline / static preview fallback
      });
  }, []);

  // Save cart to localStorage and sync with MongoDB if signed in
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }

    if (authToken && !skipNextSyncRef.current) {
      fetch(apiUrl('/api/user/sync'), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ cart: dehydrateCart(cart) }),
      }).catch(() => {});
    }
  }, [cart, authToken]);

  // Save wishlist to localStorage and sync with MongoDB if signed in
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_WISHLIST_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore storage errors
    }

    if (authToken && !skipNextSyncRef.current) {
      fetch(apiUrl('/api/user/sync'), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ wishlist }),
      }).catch(() => {});
    }
  }, [wishlist, authToken]);

  useEffect(() => {
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
    }
  });

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (msg: string) => {
    setToast(msg);
  };

  const totalBagCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (showSavedOnly && !wishlist.includes(p.id)) return false;
      if (!query) return true;
      return (
        p.name.toLowerCase().includes(query) ||
        p.subtitle.toLowerCase().includes(query) ||
        p.materials.some((m) => m.toLowerCase().includes(query)) ||
        p.category.toLowerCase().includes(query)
      );
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.priceUSD - b.priceUSD);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.priceUSD - a.priceUSD);
    }
    return list;
  }, [products, selectedCategory, searchQuery, sortBy, showSavedOnly, wishlist]);

  const handleAddToCart = (product: Product, colorway: string) => {
    if (totalBagCount >= MAX_ORDER_ITEMS) {
      showToast(`Maximum ${MAX_ORDER_ITEMS} pieces allowed per order request`);
      setCartOpen(true);
      return;
    }

    setCart((prev) => {
      const currentTotal = prev.reduce((sum, i) => sum + i.quantity, 0);
      if (currentTotal >= MAX_ORDER_ITEMS) return prev;

      const existing = prev.find(
        (item) => item.product.id === product.id && item.colorway === colorway
      );
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id && item.colorway === colorway
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, colorway, quantity: 1 }];
    });
    showToast(`Added ${product.name} (${colorway}) to your bag`);
  };

  const handleUpdateQty = (productId: string, colorway: string, delta: number) => {
    setCart((prev) => {
      const currentTotal = prev.reduce((sum, i) => sum + i.quantity, 0);
      if (delta > 0 && currentTotal >= MAX_ORDER_ITEMS) {
        showToast(`Maximum ${MAX_ORDER_ITEMS} pieces allowed per order request`);
        return prev;
      }

      const maxAllowedDelta =
        delta > 0 ? Math.min(delta, MAX_ORDER_ITEMS - currentTotal) : delta;

      return prev
        .map((item) =>
          item.product.id === productId && item.colorway === colorway
            ? { ...item, quantity: Math.min(MAX_ORDER_ITEMS, item.quantity + maxAllowedDelta) }
            : item
        )
        .filter((item) => item.quantity > 0);
    });
  };

  const handleRemoveItem = (productId: string, colorway: string) => {
    setCart((prev) =>
      prev.filter((item) => !(item.product.id === productId && item.colorway === colorway))
    );
  };

  const handleToggleSave = (productId: string) => {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      showToast(exists ? 'Removed from saved pieces' : 'Saved to your wishlist');
      return next;
    });
  };

  const handleAuthSuccess = (token: string, user: AuthUser) => {
    skipNextSyncRef.current = true;
    setAuthToken(token);
    setCurrentUser(user);
    setCart(hydrateCart(user.cart || [], products));
    setWishlist(user.wishlist || []);
    try {
      localStorage.setItem(STORAGE_TOKEN_KEY, token);
      localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(user));
    } catch {
      // ignore storage errors
    }
    showToast(`Welcome back, ${user.name.split(' ')[0]}`);
  };

  const handleSignOut = () => {
    setAuthToken(null);
    setCurrentUser(null);
    try {
      localStorage.removeItem(STORAGE_TOKEN_KEY);
      localStorage.removeItem(STORAGE_USER_KEY);
    } catch {
      // ignore
    }
    showToast('Signed out — continuing as guest');
  };

  const handleBespokeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBespokeSending(true);
    try {
      await fetch(apiUrl('/api/bespoke'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: bespokeName,
          email: bespokeEmail,
          message: bespokeMessage,
        }),
      });
    } catch {
      // Fallback gracefully
    } finally {
      setBespokeSending(false);
      setBespokeSent(true);
      setBespokeName('');
      setBespokeEmail('');
      setBespokeMessage('');
      showToast('Custom inquiry sent to thehomeceylon@gmail.com');
    }
  };

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterJoined(true);
    setNewsletterEmail('');
    showToast('Welcome to the home ceylon journal');
  };

  return (
    <div>
      {/* Announcement Bar */}
      <div className="announcement-bar">
        <div className="container announcement-inner">
          <span>Handcrafted in Sri Lanka</span>
          <span className="announcement-dot" aria-hidden="true">•</span>
          <span>Small-Batch Bags &amp; Island Goods</span>
          <span className="announcement-dot" aria-hidden="true">•</span>
          <span>Island-Wide &amp; Worldwide Shipping</span>
        </div>
      </div>

      {/* Header */}
      <header className="site-header">
        <div className="container header-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <nav className="header-nav" aria-label="Primary navigation">
              <a className="nav-link" href="#collection">Collection</a>
              <a className="nav-link" href="#craft">Our Craft</a>
              <a className="nav-link" href="#bespoke">Custom &amp; What Not</a>
            </nav>
          </div>

          <a href="#top" className="brand-logo" id="top">
            <span className="brand-wordmark">the home ceylon</span>
            <span className="brand-submark">Handmade Bags &amp; Island Objects</span>
          </a>

          <div className="header-actions">
            <div className="currency-toggle" role="group" aria-label="Select currency">
              <button
                type="button"
                className={`currency-btn ${currency === 'USD' ? 'active' : ''}`}
                onClick={() => setCurrency('USD')}
              >
                USD
              </button>
              <button
                type="button"
                className={`currency-btn ${currency === 'LKR' ? 'active' : ''}`}
                onClick={() => setCurrency('LKR')}
              >
                LKR
              </button>
            </div>

            {currentUser ? (
              <button
                type="button"
                className="icon-btn"
                onClick={handleSignOut}
                title={`Signed in as ${currentUser.email} — Click to sign out`}
                aria-label="Sign out"
              >
                <User size={16} />
                <span className="desktop-only-label">{currentUser.name.split(' ')[0]}</span>
                <LogOut size={14} style={{ opacity: 0.7 }} />
              </button>
            ) : (
              <button
                type="button"
                className="icon-btn"
                onClick={() => setAuthOpen(true)}
                aria-label="Sign in or create account"
              >
                <User size={16} />
                <span className="desktop-only-label">Sign In</span>
              </button>
            )}

            <button
              type="button"
              className="icon-btn"
              onClick={() => {
                setShowSavedOnly((prev) => !prev);
                document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' });
              }}
              aria-label="Toggle saved wishlist filter"
              title="Filter by saved pieces"
            >
              <Heart
                size={16}
                fill={showSavedOnly ? 'var(--accent-cinnamon)' : 'none'}
                color={showSavedOnly ? 'var(--accent-cinnamon)' : 'currentColor'}
              />
              {wishlist.length > 0 && <span style={{ fontSize: 12 }}>{wishlist.length}</span>}
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={() => setCartOpen(true)}
              aria-label={`Open shopping bag (${totalBagCount} of ${MAX_ORDER_ITEMS} items)`}
            >
              <ShoppingBag size={17} />
              <span>Bag</span>
              <span className="cart-count-pill">
                {totalBagCount}/{MAX_ORDER_ITEMS}
              </span>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div
            style={{
              padding: '14px 24px 20px',
              borderTop: '1px solid var(--border-hairline)',
              backgroundColor: 'var(--bg-ivory)',
              display: 'grid',
              gap: 12,
            }}
          >
            <a className="nav-link" href="#collection" onClick={() => setMobileMenuOpen(false)}>
              Collection
            </a>
            <a className="nav-link" href="#craft" onClick={() => setMobileMenuOpen(false)}>
              Our Craft
            </a>
            <a className="nav-link" href="#bespoke" onClick={() => setMobileMenuOpen(false)}>
              Custom &amp; What Not
            </a>
            {currentUser ? (
              <button
                type="button"
                className="nav-link"
                style={{ background: 'none', border: 'none', textAlign: 'left', padding: 0, cursor: 'pointer' }}
                onClick={() => {
                  handleSignOut();
                  setMobileMenuOpen(false);
                }}
              >
                Sign Out ({currentUser.name})
              </button>
            ) : (
              <button
                type="button"
                className="nav-link"
                style={{ background: 'none', border: 'none', textAlign: 'left', padding: 0, cursor: 'pointer' }}
                onClick={() => {
                  setMobileMenuOpen(false);
                  setAuthOpen(true);
                }}
              >
                Sign In / Create Account
              </button>
            )}
            <div style={{ display: 'flex', gap: 8, paddingTop: 4 }}>
              <button
                type="button"
                className={`currency-btn ${currency === 'USD' ? 'active' : ''}`}
                onClick={() => setCurrency('USD')}
              >
                USD ($)
              </button>
              <button
                type="button"
                className={`currency-btn ${currency === 'LKR' ? 'active' : ''}`}
                onClick={() => setCurrency('LKR')}
              >
                LKR (₨)
              </button>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* Hero */}
        <section className="hero-section">
          <div className="container hero-grid">
            <div>
              <div className="hero-eyebrow">
                <span className="hero-eyebrow-line" />
                <span>Colombo · Kandy · Galle</span>
              </div>
              <h1 className="hero-title">
                Woven by hand, <em>carried</em> with warmth.
              </h1>
              <p className="hero-copy">
                Welcome to <strong>the home ceylon</strong>—small-batch handmade bags, handloomed
                totes, braided palmyra buckets, and thoughtful island objects crafted alongside
                Sri Lankan weaving cooperatives.
              </p>
              <div className="hero-cta-group">
                <a href="#collection" className="btn-primary">
                  Shop the Collection <ArrowRight size={16} />
                </a>
                <a href="#craft" className="btn-secondary">
                  Meet the Makers
                </a>
              </div>

              <div className="hero-stats">
                <div>
                  <div className="stat-value">100%</div>
                  <div className="stat-label">Natural Ceylon cane, cotton &amp; palmyra</div>
                </div>
                <div>
                  <div className="stat-value">Small Batch</div>
                  <div className="stat-label">Numbered seasonal loom releases</div>
                </div>
                <div>
                  <div className="stat-value">40+ Artisans</div>
                  <div className="stat-label">Partner weavers across 5 districts</div>
                </div>
              </div>
            </div>

            <div className="hero-visual">
              <div className="hero-frame">
                <img
                  src="images/hero-ceylon.svg"
                  alt="Kandy Cane Market Tote resting on a sunlit teak verandah bench"
                />
                <div className="hero-floating-tag">
                  <div>
                    <p className="floating-tag-title">Kandy Cane Market Tote</p>
                    <p className="floating-tag-sub">Split rattan &amp; veg-tan saddle leather</p>
                  </div>
                  <button
                    type="button"
                    className="floating-tag-link"
                    style={{ background: 'none', border: 'none', cursor: 'pointer' }}
                    onClick={() => setModalState({ product: products[0], colorIdx: 0 })}
                  >
                    Quick View →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Values Strip */}
        <section className="values-strip" aria-label="Brand promises">
          <div className="container values-grid">
            <div className="value-item">
              <div className="value-icon"><Leaf size={18} /></div>
              <div>
                <p className="value-title">Earth-First Fibers</p>
                <p className="value-desc">Unbleached cotton, jute, palmyra &amp; rush grass</p>
              </div>
            </div>
            <div className="value-item">
              <div className="value-icon"><Sun size={18} /></div>
              <div>
                <p className="value-title">Sun-Cured &amp; Hand-Loomed</p>
                <p className="value-desc">Zero assembly lines, every weave unique</p>
              </div>
            </div>
            <div className="value-item">
              <div className="value-icon"><Sparkles size={18} /></div>
              <div>
                <p className="value-title">Bags &amp; What Not</p>
                <p className="value-desc">Carriers, pouches &amp; slow-living homeware</p>
              </div>
            </div>
            <div className="value-item">
              <div className="value-icon"><Globe size={18} /></div>
              <div>
                <p className="value-title">Colombo to Anywhere</p>
                <p className="value-desc">Local courier &amp; tracked global DHL</p>
              </div>
            </div>
          </div>
        </section>

        {/* Shop Collection */}
        <section id="collection" className="section-block">
          <div className="container">
            <div className="section-header">
              <div>
                <p className="section-eyebrow">The Collection</p>
                <h2 className="section-title">Handmade Bags &amp; Island Goods</h2>
              </div>
              <p className="section-subtitle">
                Every tote, sling, pouch, and woven catchall is finished in small batches (up to{' '}
                {MAX_ORDER_ITEMS} pieces per order). Select a colorway or inspect full craft notes
                before adding to your bag.
              </p>
            </div>

            <div className="catalog-toolbar">
              <div className="category-pills" role="tablist" aria-label="Product categories">
                {CATEGORIES.map((category) => (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={selectedCategory === category}
                    className={`category-pill ${selectedCategory === category ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedCategory(category);
                      setShowSavedOnly(false);
                    }}
                  >
                    {category}
                  </button>
                ))}
              </div>

              <div className="catalog-controls">
                <div className="search-box">
                  <Search size={15} />
                  <input
                    type="search"
                    className="search-input"
                    placeholder="Search rattan, linen, tote..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    aria-label="Search products"
                  />
                </div>

                <select
                  className="sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Sort products"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                </select>
              </div>
            </div>

            {showSavedOnly && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 16px',
                  marginBottom: 22,
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--bg-travertine)',
                  fontSize: 13,
                }}
              >
                <span>Showing your saved wishlist pieces ({filteredProducts.length})</span>
                <button
                  type="button"
                  onClick={() => setShowSavedOnly(false)}
                  style={{
                    background: 'none',
                    border: 'none',
                    textDecoration: 'underline',
                    cursor: 'pointer',
                    fontWeight: 600,
                  }}
                >
                  Show all products
                </button>
              </div>
            )}

            <div className="product-grid">
              {filteredProducts.length === 0 ? (
                <div className="empty-state">
                  <p style={{ fontFamily: 'var(--font-display)', fontSize: 26, margin: '0 0 8px' }}>
                    No pieces matched your filter
                  </p>
                  <p style={{ color: 'var(--ink-muted)', margin: '0 0 18px', fontSize: 14 }}>
                    Try clearing your search or switching back to all categories.
                  </p>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      setSelectedCategory('All');
                      setSearchQuery('');
                      setShowSavedOnly(false);
                    }}
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    currency={currency}
                    isSaved={wishlist.includes(product.id)}
                    onToggleSave={handleToggleSave}
                    onAddToCart={handleAddToCart}
                    onOpenQuickView={(prod, colorIdx) => setModalState({ product: prod, colorIdx })}
                  />
                ))
              )}
            </div>
          </div>
        </section>

        {/* Craft & Story */}
        <section id="craft" className="section-block craft-section">
          <div className="container craft-grid">
            <div className="craft-image-wrap">
              <img
                src="images/craft-story.svg"
                alt="Traditional wooden handloom with natural dyed yarns in Sri Lanka"
              />
            </div>

            <div>
              <p className="section-eyebrow">Our Story &amp; Makers</p>
              <h2 className="section-title" style={{ marginBottom: 16 }}>
                Rooted in Ceylon’s Living Craft Traditions
              </h2>
              <p style={{ color: 'var(--ink-muted)', margin: '0 0 12px', lineHeight: 1.7 }}>
                <strong>the home ceylon</strong> began with a simple idea: everyday carryall bags
                and home objects should carry the warmth of the hands that shaped them. We partner
                directly with family-run handloom sheds in Thalagune, rattan weavers in Kandy, and
                palmyra artisans in the north.
              </p>

              <div className="craft-pillars">
                <div className="craft-pillar">
                  <h4>Dumbara &amp; Pedestal Handlooms</h4>
                  <p>
                    Each yard of cotton is warped and shuttled by foot-pedal loom without industrial
                    electricity, creating crisp geometric reliefs that age gracefully.
                  </p>
                </div>
                <div className="craft-pillar">
                  <h4>Zero-Waste “And What Not” Studio</h4>
                  <p>
                    Loom offcuts and remnant reeds become our zip pouches, braided coasters, and
                    table linens—nothing thoughtfully woven goes unused.
                  </p>
                </div>
                <div className="craft-pillar">
                  <h4>Fair Artisan Commissions</h4>
                  <p>
                    Makers set their own batch pricing and timelines, preserving rural heritage
                    skills for the next generation of Sri Lankan craftspeople.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Bespoke / Custom Orders */}
        <section id="bespoke" className="section-block">
          <div className="container">
            <div className="bespoke-card">
              <div>
                <p className="section-eyebrow">Bespoke &amp; Gifting</p>
                <h2 className="section-title">Custom Totes, Event Favors &amp; “What Not”</h2>
                <p className="bespoke-copy">
                  Planning a coastal wedding, boutique hotel welcome kit, or looking for a custom
                  monogrammed market tote? Share what you have in mind and our Colombo studio will
                  sketch woven swatches and timelines for you.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, fontSize: 13, opacity: 0.88 }}>
                  <span>✓ Custom leather tag monogramming</span>
                  <span>✓ Orders of 10+ pieces for events</span>
                  <span>✓ 2–3 week handloom lead time</span>
                </div>
              </div>

              <div className="bespoke-form">
                {bespokeSent ? (
                  <div style={{ textAlign: 'center', padding: '24px 10px' }}>
                    <Check size={34} style={{ color: '#ddb474', margin: '0 auto 10px' }} />
                    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 26, margin: '0 0 8px' }}>
                      Note Sent to the Studio
                    </h3>
                    <p style={{ fontSize: 13.5, opacity: 0.8, margin: '0 0 18px' }}>
                      We’ll reply within 24 hours with loom colorways and pricing.
                    </p>
                    <button type="button" className="btn-gold" onClick={() => setBespokeSent(false)}>
                      Send Another Inquiry
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleBespokeSubmit} style={{ display: 'grid', gap: 12 }}>
                    <input
                      className="bespoke-input"
                      required
                      placeholder="Your name"
                      value={bespokeName}
                      onChange={(e) => setBespokeName(e.target.value)}
                    />
                    <input
                      className="bespoke-input"
                      type="email"
                      required
                      placeholder="Email address"
                      value={bespokeEmail}
                      onChange={(e) => setBespokeEmail(e.target.value)}
                    />
                    <textarea
                      className="bespoke-textarea"
                      rows={3}
                      required
                      placeholder="Tell us about your custom bag, color palette, or quantity..."
                      value={bespokeMessage}
                      onChange={(e) => setBespokeMessage(e.target.value)}
                    />
                    <button type="submit" className="btn-gold" disabled={bespokeSending}>
                      {bespokeSending ? 'Sending...' : 'Request Custom Swatches'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <h3 className="footer-brand">the home ceylon</h3>
              <p className="footer-text">
                Handmade bags, woven totes, and thoughtful island objects crafted in small batches
                across Sri Lanka.
              </p>
            </div>

            <div>
              <h4 className="footer-heading">Shop</h4>
              <ul className="footer-links">
                {CATEGORIES.map((cat) => (
                  <li key={cat}>
                    <button
                      type="button"
                      className="footer-link-btn"
                      onClick={() => {
                        setSelectedCategory(cat);
                        document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                    >
                      {cat}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="footer-heading">Studio</h4>
              <ul className="footer-links">
                <li>Colombo 07 Atelier · By Appointment</li>
                <li>Galle Fort Weekend Trunk</li>
                <li>thehomeceylon@gmail.com</li>
                <li>Instagram: @thehomeceylon</li>
              </ul>
            </div>

            <div>
              <h4 className="footer-heading">Loom Dispatches</h4>
              <p className="footer-text">
                First access to numbered small-batch drops and seasonal Ceylon weaves.
              </p>
              {newsletterJoined ? (
                <p style={{ color: '#ddb474', fontSize: 13, marginTop: 12 }}>
                  Thank you—you are on the list for our next batch release.
                </p>
              ) : (
                <form className="newsletter-row" onSubmit={handleNewsletterSubmit}>
                  <input
                    type="email"
                    required
                    className="newsletter-input"
                    placeholder="Email address"
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    aria-label="Email address for newsletter"
                  />
                  <button type="submit" className="btn-gold" style={{ padding: '10px 16px' }}>
                    Join
                  </button>
                </form>
              )}
            </div>
          </div>

          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} the home ceylon. Crafted with island warmth.</span>
            <div style={{ display: 'flex', gap: 16 }}>
              <button
                type="button"
                className="footer-link-btn"
                onClick={() => setCurrency(currency === 'USD' ? 'LKR' : 'USD')}
              >
                Currency: {currency} (Switch to {currency === 'USD' ? 'LKR' : 'USD'})
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Quick View Modal */}
      {modalState && (
        <ProductModal
          product={modalState.product}
          initialColorIdx={modalState.colorIdx}
          currency={currency}
          onClose={() => setModalState(null)}
          onAddToCart={handleAddToCart}
        />
      )}

      {/* Customer Account Sign-In / Registration Modal */}
      <AuthModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        guestCart={dehydrateCart(cart)}
        guestWishlist={wishlist}
        onAuthSuccess={handleAuthSuccess}
      />

      {/* Shopping Bag Drawer */}
      <CartDrawer
        isOpen={cartOpen}
        items={cart}
        currency={currency}
        maxOrderItems={MAX_ORDER_ITEMS}
        currentUser={currentUser}
        authToken={authToken}
        onOpenAuth={() => setAuthOpen(true)}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
      />

      {/* Toast Feedback */}
      {toast && (
        <div className="toast-banner" role="status" aria-live="polite">
          <Check size={16} style={{ color: '#ddb474' }} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default App;
