process.env.SERVE_CLIENT = 'false';

import app from '../server/src/app.js';
import { connectDatabase } from '../server/src/config/db.js';

let initPromise = null;

function ensureInitialized() {
  if (!initPromise) {
    initPromise = connectDatabase().catch((err) => {
      console.warn('[vercel-api] Continuing in memory-fallback mode:', err.message);
    });
  }
  return initPromise;
}

export default async function handler(req, res) {
  await ensureInitialized();
  return app(req, res);
}
