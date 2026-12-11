import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { getProfile, login, signup } from '../services/authService.js';
import {
  deleteSavedTrip,
  getSavedTrips,
  saveTrip,
} from '../services/savedTripService.js';
import { getFoodOrders } from '../services/foodService.js';
import { getHotelBookings } from '../services/hotelService.js';

const router = Router();

router.post('/signup', async (req, res, next) => {
  try {
    const result = await signup(req.body || {});
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const result = await login(req.body || {});
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await getProfile(req.user.id);
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

router.get('/trips', requireAuth, async (req, res, next) => {
  try {
    const data = await getSavedTrips(req.user.id);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.post('/trips', requireAuth, async (req, res, next) => {
  try {
    const result = await saveTrip(req.user.id, req.body?.pnr);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.delete('/trips/:tripId', requireAuth, async (req, res, next) => {
  try {
    const result = await deleteSavedTrip(req.user.id, req.params.tripId);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/history', requireAuth, async (req, res, next) => {
  try {
    const clientId = req.header('x-client-id') || 'guest';
    const [foodRes, hotelRes] = await Promise.all([
      getFoodOrders({ clientId, userId: req.user.id }),
      getHotelBookings({ clientId, userId: req.user.id }),
    ]);
    res.json({
      foodOrders: foodRes.orders || [],
      hotelBookings: hotelRes.bookings || [],
    });
  } catch (err) {
    next(err);
  }
});

export default router;
