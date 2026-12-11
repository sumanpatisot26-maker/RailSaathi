import { Router } from 'express';
import { optionalAuth } from '../middleware/authMiddleware.js';
import {
  getFoodOrders,
  getRestaurantsByStation,
  getStationsWithFood,
  placeFoodOrder,
} from '../services/foodService.js';

const router = Router();
router.use(optionalAuth);

router.get('/stations', async (req, res, next) => {
  try {
    const data = await getStationsWithFood(req.query.trainNumber);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/stations/:stationCode/restaurants', async (req, res, next) => {
  try {
    const vegOnly = req.query.vegOnly === 'true';
    const data = await getRestaurantsByStation(req.params.stationCode, { vegOnly });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/orders', async (req, res, next) => {
  try {
    const clientId = req.header('x-client-id') || 'guest';
    const data = await getFoodOrders({ clientId, userId: req.user?.id || null });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.post('/orders', async (req, res, next) => {
  try {
    const clientId = req.header('x-client-id') || 'guest';
    const result = await placeFoodOrder({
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
