import { Router } from 'express';
import { optionalAuth } from '../middleware/authMiddleware.js';
import {
  createAssistBooking,
  getAssistanceDirectory,
  getAssistBookings,
} from '../services/assistanceService.js';

const router = Router();
router.use(optionalAuth);

router.get('/', (req, res) => {
  const data = getAssistanceDirectory({
    stationCode: req.query.station || 'VSKP',
  });
  res.json(data);
});

router.get('/bookings', async (req, res, next) => {
  try {
    const clientId = req.header('x-client-id') || 'guest';
    const data = await getAssistBookings({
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
    const data = await createAssistBooking({
      ...(req.body || {}),
      clientId,
      userId: req.user?.id || null,
    });
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
});

export default router;
