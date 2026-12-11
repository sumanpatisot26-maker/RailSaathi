import { Router } from 'express';
import { isDbConnected } from '../config/db.js';
import { env } from '../config/env.js';

const router = Router();

router.get('/', (_req, res) => {
  res.json({
    ok: true,
    app: 'RailSaathi API',
    demoMode: env.demoMode || !env.railApiKey,
    providers: {
      railConfigured: Boolean(env.railApiUrl && env.railApiKey),
      foodConfigured: Boolean(env.foodApiUrl && env.foodApiKey),
      hotelConfigured: Boolean(env.hotelApiUrl && env.hotelApiKey),
    },
    cacheTtlSeconds: env.cacheTtlSeconds,
    database: isDbConnected() ? 'mongodb' : 'memory-fallback',
    timestamp: new Date().toISOString(),
  });
});

export default router;
