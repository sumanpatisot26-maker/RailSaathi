import { Router } from 'express';
import { optionalAuth } from '../middleware/authMiddleware.js';
import {
  createHotelBooking,
  getHotelBookings,
} from '../services/hotelService.js';
import {
  createTrainBooking,
  listTrainBookings,
} from '../services/trainBookingService.js';

const router = Router();
router.use(optionalAuth);

router.get('/', async (req, res, next) => {
  try {
    const clientId = req.header('x-client-id') || 'guest';
    const userId = req.user?.id || null;
    const [staysRes, trainsRes] = await Promise.all([
      getHotelBookings(clientId),
      listTrainBookings({ clientId, userId }),
    ]);

    res.json({
      hotelBookings: staysRes.bookings || [],
      trainBookings: trainsRes.bookings || [],
      totalCount:
        (staysRes.bookings?.length || 0) + (trainsRes.bookings?.length || 0),
      isDemo: true,
      dataLabel: 'Demo data',
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const body = req.body || {};
    const clientId = req.header('x-client-id') || 'guest';
    const userId = req.user?.id || null;

    if (body.hotelId) {
      const result = await createHotelBooking({
        clientId,
        userId,
        ...body,
      });
      return res.status(201).json({ ...result, bookingKind: 'STAY' });
    }

    if (body.trainNumber) {
      const result = await createTrainBooking({
        clientId,
        userId,
        ...body,
      });
      return res.status(201).json({ ...result, bookingKind: 'TRAIN' });
    }

    const err = new Error(
      'Invalid booking payload: include hotelId for a station stay/waiting hall or trainNumber for a train ticket.'
    );
    err.statusCode = 400;
    err.code = 'INVALID_BOOKING_PAYLOAD';
    throw err;
  } catch (err) {
    next(err);
  }
});

export default router;
