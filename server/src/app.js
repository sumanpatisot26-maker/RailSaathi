import express from 'express';
import compression from 'compression';
import cors from 'cors';
import helmet from 'helmet';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import healthRoutes from './routes/healthRoutes.js';
import pnrRoutes from './routes/pnrRoutes.js';
import trainRoutes from './routes/trainRoutes.js';
import searchHistoryRoutes from './routes/searchHistoryRoutes.js';
import foodRoutes from './routes/foodRoutes.js';
import hotelRoutes from './routes/hotelRoutes.js';
import authRoutes from './routes/authRoutes.js';
import emergencyRoutes from './routes/emergencyRoutes.js';
import localGuideRoutes from './routes/localGuideRoutes.js';
import monetizationRoutes from './routes/monetizationRoutes.js';
import transitRoutes from './routes/transitRoutes.js';
import festivalRoutes from './routes/festivalRoutes.js';
import assistanceRoutes from './routes/assistanceRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDistDir = path.resolve(__dirname, '../../client/dist');

const app = express();

app.set('trust proxy', 1);
app.use(compression({ threshold: 1024 }));
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginOpenerPolicy: false,
    crossOriginResourcePolicy: false,
    originAgentCluster: false,
    hsts: false,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  })
);
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: '100kb' }));

let dbInitPromise = null;
app.use('/api', async (_req, _res, next) => {
  if (!dbInitPromise) {
    dbInitPromise = connectDatabase().catch(() => {});
  }
  await dbInitPromise;
  next();
});

// Edge/browser HTTP cache hints for lightweight read-only catalog endpoints on slow 2G/3G links
const CACHEABLE_API_PREFIXES = [
  '/api/trains/book/stations',
  '/api/trains/search',
  '/api/festivals',
  '/api/local-guide',
  '/api/hotels/stations',
  '/api/transit/metro',
];

app.use((req, res, next) => {
  if (
    req.method === 'GET' &&
    CACHEABLE_API_PREFIXES.some((prefix) => req.path.startsWith(prefix))
  ) {
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  }
  next();
});

const SITEMAP_PATHS = [
  '/',
  '/book-train',
  '/pnr',
  '/tracking',
  '/map',
  '/seats',
  '/food',
  '/hotels',
  '/waiting-hall',
  '/explore',
  '/festivals',
  '/metro',
  '/bus',
  '/senior-assist',
  '/download',
  '/emergency',
];

app.get('/robots.txt', (req, res) => {
  const host = req.get('host');
  const proto = req.get('x-forwarded-proto') || req.protocol || 'https';
  const baseUrl = host ? `${proto}://${host}` : 'https://railsaathi.vercel.app';
  res
    .type('text/plain')
    .send(
      `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${baseUrl}/sitemap.xml\n`
    );
});

app.get('/sitemap.xml', (req, res) => {
  const host = req.get('host');
  const proto = req.get('x-forwarded-proto') || req.protocol || 'https';
  const baseUrl = host ? `${proto}://${host}` : 'https://railsaathi.vercel.app';
  const urls = SITEMAP_PATHS.map(
    (p) => `  <url><loc>${baseUrl}${p}</loc><changefreq>daily</changefreq></url>`
  ).join('\n');
  res.type('application/xml').send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`
  );
});

app.use('/api/health', healthRoutes);
app.use('/api/pnr', pnrRoutes);
app.use('/api/trains', trainRoutes);
app.use('/api/searches', searchHistoryRoutes);
app.use('/api/food', foodRoutes);
app.use('/api/hotels', hotelRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/emergency', emergencyRoutes);
app.use('/api/local-guide', localGuideRoutes);
app.use('/api/monetization', monetizationRoutes);
app.use('/api/transit', transitRoutes);
app.use('/api/festivals', festivalRoutes);
app.use('/api/assistance', assistanceRoutes);
app.use('/api/bookings', bookingRoutes);

app.use('/api', (_req, res) => {
  res.status(404).json({
    error: 'NOT_FOUND',
    message: 'API route not found.',
  });
});

if (
  !process.env.VERCEL &&
  process.env.SERVE_CLIENT !== 'false' &&
  fs.existsSync(clientDistDir)
) {
  app.use(
    express.static(clientDistDir, {
      etag: true,
      lastModified: true,
      setHeaders(res, filePath) {
        if (filePath.endsWith('index.html') || filePath.endsWith('sw.js')) {
          res.setHeader('Cache-Control', 'no-cache');
        } else if (filePath.endsWith('.webmanifest')) {
          res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-cache');
        } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        } else if (/\.(jpg|jpeg|png|webp|svg|ico)$/i.test(filePath)) {
          res.setHeader('Cache-Control', 'public, max-age=604800');
        }
      },
    })
  );
  app.get('*', (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(clientDistDir, 'index.html'));
  });
}

app.use((_req, res) => {
  res.status(404).json({
    error: 'NOT_FOUND',
    message: 'API route not found.',
  });
});

app.use((err, _req, res, _next) => {
  const status = err.statusCode || 500;
  res.status(status).json({
    error: err.code || 'INTERNAL_ERROR',
    message: err.message || 'Something went wrong on the server.',
  });
});

export default app;
