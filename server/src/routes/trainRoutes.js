import { Router } from 'express';
import { optionalAuth } from '../middleware/authMiddleware.js';
import {
  getLiveTracking,
  getTrainRouteMap,
  searchTrains,
} from '../services/trainService.js';
import {
  cancelTrainBooking,
  createTrainBooking,
  getTrainBookingStations,
  listTrainBookings,
  searchBookableTrains,
} from '../services/trainBookingService.js';
import { getCoachLayout } from '../services/coachLayoutService.js';
import { saveRecentSearch } from '../services/recentSearchService.js';
import { env } from '../config/env.js';
import { withApiCache } from '../utils/ttlCache.js';

const CACHE_TTL_MS = env.cacheTtlSeconds * 1000;

const router = Router();
router.use(optionalAuth);

router.get('/book/stations', async (_req, res, next) => {
  try {
    const data = await getTrainBookingStations();
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/book/search', async (req, res, next) => {
  try {
    const data = await searchBookableTrains({
      from: req.query.from,
      to: req.query.to,
      date: req.query.date,
      quota: req.query.quota,
      travelClass: req.query.travelClass,
      q: req.query.q,
      limit: req.query.limit,
    });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/bookings', async (req, res, next) => {
  try {
    const clientId = req.header('x-client-id') || 'guest';
    const data = await listTrainBookings({
      clientId,
      userId: req.user?.id || null,
    });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.post('/bookings', async (req, res, next) => {
  try {
    const clientId = req.header('x-client-id') || 'guest';
    const data = await createTrainBooking({
      ...(req.body || {}),
      clientId,
      userId: req.user?.id || null,
    });
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
});

router.post('/bookings/:pnr/cancel', async (req, res, next) => {
  try {
    const clientId = req.header('x-client-id') || 'guest';
    const data = await cancelTrainBooking({
      pnr: req.params.pnr,
      clientId,
      userId: req.user?.id || null,
    });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/search', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const limit = String(req.query.limit || '30');
    const data = await withApiCache(
      `trains:search:${q}:${limit}`,
      CACHE_TTL_MS,
      () => searchTrains(q, { limit }),
      res
    );
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/coach-layout', async (req, res, next) => {
  try {
    const data = await getCoachLayout({
      travelClass: req.query.class || '2A',
      coachCode: req.query.coach,
      berthNumber: req.query.berth,
    });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/:trainNumber/route', async (req, res, next) => {
  try {
    const data = await withApiCache(
      `trains:route:${req.params.trainNumber}`,
      CACHE_TTL_MS,
      () => getTrainRouteMap(req.params.trainNumber),
      res
    );
    res.json(data);
  } catch (err) {
    next(err);
  }
});

async function handleLiveTracking(req, res, next) {
  try {
    const dateKey = String(req.query.date || '').trim();
    const data = await withApiCache(
      `trains:live:${req.params.trainNumber}:${dateKey}`,
      CACHE_TTL_MS,
      () => getLiveTracking(req.params.trainNumber, req.query.date),
      res
    );
    const clientId = req.header('x-client-id');
    const first = data.stations?.[0];
    const last = data.stations?.[data.stations.length - 1];

    if (clientId && first && last) {
      await saveRecentSearch(clientId, {
        searchType: 'train',
        query: data.trainNumber,
        summary: `${data.trainNumber} · ${data.trainName} (${first.code} → ${last.code})`,
        badge: data.delayMinutes === 0 ? 'On Time' : `+${data.delayMinutes}m`,
      });
    }

    res.json(data);
  } catch (err) {
    next(err);
  }
}

router.get('/:trainNumber/live', handleLiveTracking);
router.get('/:trainNumber/tracking', handleLiveTracking);

export default router;
