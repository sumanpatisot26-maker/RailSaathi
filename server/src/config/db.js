import mongoose from 'mongoose';
import { env } from './env.js';

let connected = false;

export async function connectDatabase() {
  if (
    process.env.VERCEL &&
    (!process.env.MONGODB_URI || env.mongodbUri.includes('127.0.0.1'))
  ) {
    connected = false;
    return;
  }

  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 3000,
    });
    connected = true;
    console.log('[db] Connected to MongoDB');
  } catch (err) {
    connected = false;
    if (env.allowMemoryFallback) {
      console.warn(
        `[db] MongoDB unavailable (${err.message}). Running with in-memory recent-search fallback.`
      );
    } else {
      throw err;
    }
  }
}

export function isDbConnected() {
  return connected && mongoose.connection.readyState === 1;
}
