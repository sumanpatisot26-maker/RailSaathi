import { Router } from 'express';
import {
  getLocalGuide,
  getLocalGuideCities,
} from '../services/localGuideService.js';

const router = Router();

router.get('/cities', async (_req, res, next) => {
  try {
    const data = await getLocalGuideCities();
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const data = await getLocalGuide({
      stationCode: req.query.station,
      lat: req.query.lat,
      lng: req.query.lng,
      trainNumber: req.query.trainNumber,
      query: req.query.q,
    });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

export default router;
