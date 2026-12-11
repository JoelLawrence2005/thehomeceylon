export const MAX_ORDER_ITEMS = 10;

export type ProductCategory =
  | 'Totes & Market'
  | 'Crossbody & Slings'
  | 'Bucket & Evening'
  | 'Pouches & What Not';

export interface ProductColorway {
  name: string;
  hex: string;
}

export interface ProductDoc {
  id: string;
  name: string;
  subtitle: string;
  category: ProductCategory;
  priceUSD: number;
  priceLKR: number;
  image: string;
  galleryImages?: string[];
  badge?: string;
  dimensions: string;
  materials: string[];
  craftRegion: string;
  description: string;
  careNote: string;
  colorways: ProductColorway[];
  inStock: boolean;
  sortOrder?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CustomerDoc {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  phone?: string;
  city?: string;
  address?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CartItemDoc {
  productId: string;
  name: string;
  image: string;
  colorway: string;
  priceUSD: number;
  priceLKR: number;
  quantity: number;
}

export interface CartDoc {
  ownerKey: string; // "user:<customerId>" or "guest:<guestId>"
  customerId?: string;
  guestId?: string;
  items: CartItemDoc[];
  updatedAt: Date;
}

export interface QuoteDoc {
  quoteRef: string;
  customerId?: string;
  guestId?: string;
  isGuest: boolean;
  customer: {
    name: string;
    email: string;
    phone: string;
    city: string;
    address?: string;
  };
  note?: string;
  currency: 'USD' | 'LKR';
  items: CartItemDoc[];
  totalItems: number;
  subtotalUSD: number;
  subtotalLKR: number;
  status: 'new' | 'reviewed' | 'confirmed' | 'completed';
  emailSent: boolean;
  createdAt: Date;
}

export interface BespokeInquiryDoc {
  inquiryRef: string;
  name: string;
  email: string;
  message: string;
  emailSent: boolean;
  createdAt: Date;
}
