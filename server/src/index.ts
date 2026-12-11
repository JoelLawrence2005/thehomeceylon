import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import { connectToDatabase } from './db.js';
import { attachIdentity } from './middleware/auth.js';
import authRoutes from './routes/auth.js';
import cartRoutes from './routes/cart.js';
import productRoutes from './routes/products.js';
import quoteRoutes from './routes/quotes.js';
import { ensureSeedProducts } from './seed.js';

const app = express();
const port = Number(process.env.PORT) || 4000;

const allowedOrigins = (process.env.CORS_ORIGIN || '*')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      }
    },
    credentials: false,
  })
);

app.use(express.json({ limit: '4mb' }));
app.use(attachIdentity);

app.get('/api/health', async (_req, res) => {
  try {
    await connectToDatabase();
    res.json({ ok: true, database: 'connected' });
  } catch (err) {
    res.status(500).json({ ok: false, error: (err as Error).message });
  }
});

app.use('/api/products', productRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/quotes', quoteRoutes);

// Also mount /api/inquiries cleanly from quoteRoutes handler
app.post('/api/inquiries', (req, res, next) => {
  req.url = '/inquiries';
  quoteRoutes(req, res, next);
});

async function start() {
  await connectToDatabase();
  const seededCount = await ensureSeedProducts();
  console.log(`MongoDB connected. Products in catalogue: ${seededCount}`);

  app.listen(port, () => {
    console.log(`the home ceylon API running on port ${port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
