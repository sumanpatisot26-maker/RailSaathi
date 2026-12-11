import { Router } from 'express';
import { optionalAuth } from '../middleware/authMiddleware.js';
import {
  checkWaitingHallByPnr,
  createHotelBooking,
  getHotelBookings,
  getHotelsNearStation,
  getHotelStations,
} from '../services/hotelService.js';

const router = Router();
router.use(optionalAuth);

router.get('/waiting-hall/check-pnr', async (req, res, next) => {
  try {
    const data = await checkWaitingHallByPnr(req.query.pnr);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/stations', async (_req, res, next) => {
  try {
    const data = await getHotelStations();
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const data = await getHotelsNearStation({
      stationCode: req.query.station || 'MMCT',
      stayType: req.query.stayType || 'ALL',
      maxPrice: req.query.maxPrice,
      minRating: req.query.minRating,
      maxDistanceKm: req.query.maxDistance,
      sortBy: req.query.sortBy,
    });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/bookings', async (req, res, next) => {
  try {
    const clientId = req.header('x-client-id') || 'guest';
    const data = await getHotelBookings({ clientId, userId: req.user?.id || null });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.post('/bookings', async (req, res, next) => {
  try {
    const clientId = req.header('x-client-id') || 'guest';
    const result = await createHotelBooking({
      ...(req.body || {}),
      clientId,
      userId: req.user?.id || null,
    });
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
