const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    subtitle: { type: String, default: '' },
    category: {
      type: String,
      enum: [
        'Totes & Market',
        'Crossbody & Slings',
        'Bucket & Evening',
        'Pouches & What Not',
      ],
      default: 'Totes & Market',
    },
    priceUSD: { type: Number, required: true },
    priceLKR: { type: Number, required: true },
    image: { type: String, required: true },
    badge: { type: String, default: '' },
    dimensions: { type: String, default: '' },
    materials: { type: [String], default: [] },
    craftRegion: { type: String, default: 'Sri Lanka' },
    description: { type: String, default: '' },
    careNote: { type: String, default: '' },
    colorways: [
      {
        name: { type: String, required: true },
        hex: { type: String, required: true },
        _id: false,
      },
    ],
    inStock: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const cartItemSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true },
    colorway: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1, max: 10 },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    phone: { type: String, default: '' },
    shippingCity: { type: String, default: '' },
    cart: { type: [cartItemSchema], default: [] },
    wishlist: { type: [String], default: [] },
  },
  { timestamps: true }
);

const quoteSchema = new mongoose.Schema(
  {
    quoteNumber: { type: String, required: true, unique: true },
    customer: {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      isGuest: { type: Boolean, default: true },
      name: { type: String, required: true },
      email: { type: String, required: true },
      phone: { type: String, default: '' },
      shippingCity: { type: String, required: true },
      notes: { type: String, default: '' },
    },
    currency: { type: String, enum: ['USD', 'LKR'], default: 'USD' },
    items: [
      {
        productId: String,
        name: String,
        colorway: String,
        quantity: Number,
        unitPriceUSD: Number,
        unitPriceLKR: Number,
      },
    ],
    totalItems: { type: Number, required: true },
    estimatedTotalUSD: { type: Number, required: true },
    estimatedTotalLKR: { type: Number, required: true },
    status: { type: String, default: 'pending' },
  },
  { timestamps: true }
);

module.exports = {
  Product: mongoose.model('Product', productSchema),
  User: mongoose.model('User', userSchema),
  Quote: mongoose.model('Quote', quoteSchema),
};
