import { Product } from '../data/products';

const STORAGE_GUEST_KEY = 'thehomeceylon_guest_id_v1';
const STORAGE_TOKEN_KEY = 'thehomeceylon_auth_token_v1';
const STORAGE_CUSTOMER_KEY = 'thehomeceylon_customer_v1';

export interface CustomerProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  city?: string;
  address?: string;
}

export interface ApiCartItem {
  productId: string;
  name: string;
  image: string;
  colorway: string;
  priceUSD: number;
  priceLKR: number;
  quantity: number;
}

export interface QuoteSummary {
  quoteRef: string;
  createdAt: string;
  status: string;
  totalItems: number;
  subtotalUSD: number;
  subtotalLKR: number;
  currency: 'USD' | 'LKR';
  items: ApiCartItem[];
}

export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_URL as string | undefined;
  if (configured && configured.trim()) {
    return configured.trim().replace(/\/+$/, '');
  }
  return '';
}

export function isBackendConfigured(): boolean {
  return Boolean(getApiBaseUrl());
}

export function getOrCreateGuestId(): string {
  try {
    const existing = localStorage.getItem(STORAGE_GUEST_KEY);
    if (existing) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `guest-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(STORAGE_GUEST_KEY, generated);
    return generated;
  } catch {
    return `guest-${Date.now()}`;
  }
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(STORAGE_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredAuth(token: string | null, customer: CustomerProfile | null): void {
  try {
    if (token && customer) {
      localStorage.setItem(STORAGE_TOKEN_KEY, token);
      localStorage.setItem(STORAGE_CUSTOMER_KEY, JSON.stringify(customer));
    } else {
      localStorage.removeItem(STORAGE_TOKEN_KEY);
      localStorage.removeItem(STORAGE_CUSTOMER_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function getStoredCustomer(): CustomerProfile | null {
  try {
    const raw = localStorage.getItem(STORAGE_CUSTOMER_KEY);
    return raw ? (JSON.parse(raw) as CustomerProfile) : null;
  } catch {
    return null;
  }
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new Error('Backend API URL is not configured yet.');
  }

  const token = getStoredToken();
  const guestId = getOrCreateGuestId();

  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('x-guest-id', guestId);
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers,
  });

  const data = (await response.json().catch(() => ({}))) as { error?: string } & T;
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

export async function fetchRemoteProducts(): Promise<Product[]> {
  const data = await apiRequest<{ products: Product[] }>('/api/products');
  return data.products;
}

export async function fetchRemoteCart(): Promise<ApiCartItem[]> {
  const data = await apiRequest<{ items: ApiCartItem[] }>('/api/cart');
  return data.items;
}

export async function saveRemoteCart(items: ApiCartItem[]): Promise<void> {
  await apiRequest('/api/cart', {
    method: 'PUT',
    body: JSON.stringify({ items }),
  });
}

export async function registerCustomer(payload: {
  name: string;
  email: string;
  password: string;
  phone?: string;
  city?: string;
}): Promise<{ token: string; customer: CustomerProfile; cart: ApiCartItem[] }> {
  return apiRequest('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function loginCustomer(payload: {
  email: string;
  password: string;
}): Promise<{ token: string; customer: CustomerProfile; cart: ApiCartItem[] }> {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchMyProfile(): Promise<{
  customer: CustomerProfile;
  quotes: QuoteSummary[];
}> {
  return apiRequest('/api/auth/me');
}

export async function updateMyProfile(payload: {
  name?: string;
  phone?: string;
  city?: string;
  address?: string;
}): Promise<{ customer: CustomerProfile }> {
  return apiRequest('/api/auth/me', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function submitQuoteRequest(payload: {
  items: ApiCartItem[];
  customer: {
    name: string;
    email: string;
    phone: string;
    city: string;
    address?: string;
  };
  note?: string;
  currency: 'USD' | 'LKR';
}): Promise<{ quoteRef: string; emailSent: boolean }> {
  return apiRequest('/api/quotes', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function submitBespokeInquiry(payload: {
  name: string;
  email: string;
  message: string;
}): Promise<{ inquiryRef: string; emailSent: boolean }> {
  return apiRequest('/api/inquiries', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function verifyAdminPasscode(passcode: string): Promise<void> {
  await apiRequest('/api/products/verify-admin', {
    method: 'POST',
    headers: { 'x-admin-passcode': passcode },
  });
}

export async function createRemoteProduct(
  passcode: string,
  product: Omit<Product, 'id'> & { id?: string }
): Promise<Product> {
  const data = await apiRequest<{ product: Product }>('/api/products', {
    method: 'POST',
    headers: { 'x-admin-passcode': passcode },
    body: JSON.stringify(product),
  });
  return data.product;
}

export async function updateRemoteProduct(
  passcode: string,
  id: string,
  updates: Partial<Product>
): Promise<Product> {
  const data = await apiRequest<{ product: Product }>(`/api/products/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'x-admin-passcode': passcode },
    body: JSON.stringify(updates),
  });
  return data.product;
}

export async function deleteRemoteProduct(passcode: string, id: string): Promise<void> {
  await apiRequest(`/api/products/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'x-admin-passcode': passcode },
  });
}
