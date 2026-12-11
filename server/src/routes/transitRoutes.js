import { Router } from 'express';
import { optionalAuth } from '../middleware/authMiddleware.js';
import {
  bookBusTicket,
  bookMetroTicket,
  getMetroData,
  getTransitBookings,
  searchBuses,
} from '../services/transitService.js';

const router = Router();
router.use(optionalAuth);

router.get('/metro', async (req, res, next) => {
  try {
    const data = await getMetroData({
      cityId: req.query.city,
      lat: req.query.lat,
      lng: req.query.lng,
    });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.post('/metro/book', async (req, res, next) => {
  try {
    const clientId = req.header('x-client-id') || 'guest';
    const data = await bookMetroTicket({
      ...(req.body || {}),
      clientId,
      userId: req.user?.id || null,
    });
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/buses', async (req, res, next) => {
  try {
    const data = await searchBuses({
      q: req.query.q,
      acType: req.query.acType,
      seatCategory: req.query.seatCategory,
    });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.post('/buses/book', async (req, res, next) => {
  try {
    const clientId = req.header('x-client-id') || 'guest';
    const data = await bookBusTicket({
      ...(req.body || {}),
      clientId,
      userId: req.user?.id || null,
    });
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/bookings', async (req, res, next) => {
  try {
    const clientId = req.header('x-client-id') || 'guest';
    const data = await getTransitBookings({
      clientId,
      userId: req.user?.id || null,
      bookingType: req.query.type,
    });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

export default router;
