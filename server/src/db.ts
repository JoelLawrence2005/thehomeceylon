import { Collection, Db, MongoClient } from 'mongodb';
import {
  BespokeInquiryDoc,
  CartDoc,
  CustomerDoc,
  ProductDoc,
  QuoteDoc,
} from './models/types.js';

let client: MongoClient | null = null;
let database: Db | null = null;

export async function connectToDatabase(): Promise<Db> {
  if (database) return database;

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set in environment variables.');
  }

  const dbName = process.env.MONGODB_DB || 'thehomeceylon';
  client = new MongoClient(uri);
  await client.connect();
  database = client.db(dbName);

  await Promise.all([
    database.collection<ProductDoc>('products').createIndex({ id: 1 }, { unique: true }),
    database.collection<CustomerDoc>('customers').createIndex({ email: 1 }, { unique: true }),
    database.collection<CustomerDoc>('customers').createIndex({ id: 1 }, { unique: true }),
    database.collection<CartDoc>('carts').createIndex({ ownerKey: 1 }, { unique: true }),
    database.collection<QuoteDoc>('quotes').createIndex({ quoteRef: 1 }, { unique: true }),
    database.collection<QuoteDoc>('quotes').createIndex({ customerId: 1, createdAt: -1 }),
  ]);

  return database;
}

export async function getCollections() {
  const db = await connectToDatabase();
  return {
    db,
    products: db.collection<ProductDoc>('products') as Collection<ProductDoc>,
    customers: db.collection<CustomerDoc>('customers') as Collection<CustomerDoc>,
    carts: db.collection<CartDoc>('carts') as Collection<CartDoc>,
    quotes: db.collection<QuoteDoc>('quotes') as Collection<QuoteDoc>,
    inquiries: db.collection<BespokeInquiryDoc>('inquiries') as Collection<BespokeInquiryDoc>,
  };
}
