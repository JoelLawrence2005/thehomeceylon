export type Currency = 'USD' | 'LKR';

export type Category =
  | 'All'
  | 'Totes & Market'
  | 'Crossbody & Slings'
  | 'Bucket & Evening'
  | 'Pouches & What Not';

export interface ProductColorway {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  name: string;
  subtitle: string;
  category: Exclude<Category, 'All'>;
  priceUSD: number;
  priceLKR: number;
  image: string;
  badge?: string;
  dimensions: string;
  materials: string[];
  craftRegion: string;
  description: string;
  careNote: string;
  colorways: ProductColorway[];
  inStock: boolean;
}

export const CATEGORIES: Category[] = [
  'All',
  'Totes & Market',
  'Crossbody & Slings',
  'Bucket & Evening',
  'Pouches & What Not',
];

export const PRODUCTS: Product[] = [
  {
    id: 'kandy-cane-tote',
    name: 'Kandy Cane Market Tote',
    subtitle: 'Handwoven Rattan & Raw Cotton Canvas',
    category: 'Totes & Market',
    priceUSD: 68,
    priceLKR: 20400,
    image: '/images/product-kandy-tote.svg',
    badge: 'Signature Piece',
    dimensions: '38 cm W × 33 cm H × 15 cm D',
    materials: ['Split Rattan Cane', 'Unbleached Ceylon Cotton', 'Veg-Tan Saddle Leather', 'Solid Brass Rivets'],
    craftRegion: 'Woven in Kandy & Finished in Colombo',
    description:
      'Structured enough to stand on its own at the weekend market, soft enough to mold to your shoulder. Hand-plaited split rattan panels meet heavyweight unbleached cotton canvas and hand-stitched saddle leather straps.',
    careNote: 'Wipe cane gently with a damp cloth; condition leather straps twice a year.',
    colorways: [
      { name: 'Raw Ecru & Saddle', hex: '#D8CBB8' },
      { name: 'Cinnamon & Walnut', hex: '#A45A3D' },
    ],
    inStock: true,
  },
  {
    id: 'galle-dumbara-crossbody',
    name: 'Galle Dumbara Crossbody',
    subtitle: 'Traditional Handloom & Aged Brass',
    category: 'Crossbody & Slings',
    priceUSD: 54,
    priceLKR: 16200,
    image: '/images/product-galle-crossbody.svg',
    badge: 'Small Batch',
    dimensions: '25 cm W × 18 cm H × 8 cm D',
    materials: ['Dumbara Handloom Cotton', 'Walnut Cowhide Trim', 'Aged Brass Clasp', 'Linen Lining'],
    craftRegion: 'Loomed in Thalagune, Central Highlands',
    description:
      'Celebrating centuries-old Dumbara weaving geometry in sun-baked terracotta, charcoal, and raw cream. Fitted with a supple adjustable leather strap and an interior slip pocket for cards and keys.',
    careNote: 'Spot clean handloom textile gently; store in included cotton dust bag.',
    colorways: [
      { name: 'Terracotta Weave', hex: '#B55B41' },
      { name: 'Indigo & Cream', hex: '#2F435A' },
    ],
    inStock: true,
  },
  {
    id: 'ella-palmyra-bucket',
    name: 'Ella Palmyra Bucket Bag',
    subtitle: 'Braided Palmyra Leaf & Linen Pouch',
    category: 'Bucket & Evening',
    priceUSD: 58,
    priceLKR: 17400,
    image: '/images/product-ella-bucket.svg',
    badge: 'Artisan Favorite',
    dimensions: '22 cm Diameter × 26 cm H',
    materials: ['Sun-Dried Palmyra Leaf', 'Seagrass Cord', 'Removable Linen Drawstring', 'Chestnut Leather Base'],
    craftRegion: 'Braided in Jaffna & Assembled in Ella',
    description:
      'A sculptural cylinder hand-braided from golden sun-cured palmyra palm leaf and natural seagrass. Inside sits a removable unbleached linen drawstring pouch so small essentials stay tucked safely away.',
    careNote: 'Keep dry and allow natural fibers to breathe away from prolonged direct dampness.',
    colorways: [
      { name: 'Sun-Cured Straw', hex: '#D6B98C' },
      { name: 'Smoked Palm', hex: '#8D7356' },
    ],
    inStock: true,
  },
  {
    id: 'colombo-crescent-sling',
    name: 'Colombo Crescent Sling',
    subtitle: 'Woven Raw Jute & Forest Handloom',
    category: 'Crossbody & Slings',
    priceUSD: 48,
    priceLKR: 14400,
    image: '/images/product-colombo-sling.svg',
    dimensions: '31 cm W × 19 cm H × 9 cm D',
    materials: ['Tight-Woven Golden Jute', 'Ceylon Tea-Green Cotton', 'Cognac Leather Strap', 'Brass YKK Zip'],
    craftRegion: 'Crafted in Galle Fort Studio',
    description:
      'Designed for hands-free island days and city errands alike. The crescent profile hugs comfortably across the chest or shoulder, blending textured golden jute with deep tea-leaf olive handloom cotton.',
    careNote: 'Brush lightly with a soft dry bristle brush to lift dust from jute weave.',
    colorways: [
      { name: 'Tea Leaf & Jute', hex: '#4F5E48' },
      { name: 'Clay & Jute', hex: '#B26E52' },
    ],
    inStock: true,
  },
  {
    id: 'cinnamon-pouch-trio',
    name: 'Cinnamon Loom Pouch Trio',
    subtitle: 'Handloomed Cotton Organizers & Tassels',
    category: 'Pouches & What Not',
    priceUSD: 32,
    priceLKR: 9600,
    image: '/images/product-artisan-goods.svg',
    badge: 'Gift Set',
    dimensions: 'Large 24×17 cm · Medium 19×13 cm · Mini 13×10 cm',
    materials: ['100% Handloomed Cotton', 'Hand-Knotted Cotton Tassels', 'Water-Resistant Waxed Liner'],
    craftRegion: 'Woven in Kurunegala Cooperative',
    description:
      'Three nesting everyday organizers cut from thick yarn-dyed handloom offcuts so nothing from the loom goes to waste. Ideal for cosmetics, travel cables, stationery, or slipping inside your market tote.',
    careNote: 'Cold gentle hand wash; lay flat in shade to dry.',
    colorways: [
      { name: 'Cinnamon & Indigo', hex: '#A95C42' },
      { name: 'Oatmeal & Slate', hex: '#C7BFB2' },
    ],
    inStock: true,
  },
  {
    id: 'verandah-rush-set',
    name: 'Verandah Rush & Linen Set',
    subtitle: 'Handwoven Catchall Tray & Table Linens',
    category: 'Pouches & What Not',
    priceUSD: 42,
    priceLKR: 12600,
    image: '/images/product-rush-set.svg',
    badge: 'Home & What Not',
    dimensions: 'Tray 28 cm Ø × 7 cm H · Set of 4 Napkins (45×45 cm)',
    materials: ['Wild Rush Grass (Pan)', 'Stonewashed Handloom Linen', 'Natural Plant Dye'],
    craftRegion: 'Woven in Bentota River Villages',
    description:
      'Our ode to "and what not"—a coiled wild rush-grass catchall basket for entryway keys, sunglasses, or warm bread, paired with four softly frayed handloom linen napkins dyed in subtle island botanicals.',
    careNote: 'Brush rush tray dry; machine wash linen napkins cold on gentle cycle.',
    colorways: [
      { name: 'Natural Reed & Ecru', hex: '#CEBA9B' },
      { name: 'Turmeric & Sand', hex: '#C79A4B' },
    ],
    inStock: true,
  },
];

export function formatPrice(product: { priceUSD: number; priceLKR: number }, currency: Currency): string {
  if (currency === 'LKR') {
    return `LKR ${product.priceLKR.toLocaleString('en-US')}`;
  }
  return `$${product.priceUSD.toFixed(0)}`;
}

export function formatAmount(amountUSD: number, amountLKR: number, currency: Currency): string {
  if (currency === 'LKR') {
    return `LKR ${amountLKR.toLocaleString('en-US')}`;
  }
  return `$${amountUSD.toFixed(0)}`;
}
