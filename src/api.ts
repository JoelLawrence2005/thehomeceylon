export const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export function apiUrl(path: string): string {
  return `${API_BASE_URL}${path}`;
}

export interface StoredCartItem {
  productId: string;
  colorway: string;
  quantity: number;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  shippingCity?: string;
  cart: StoredCartItem[];
  wishlist: string[];
}
