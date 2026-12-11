import { Router } from 'express';
import {
  getEmergencyCenters,
  getEmergencyStations,
} from '../services/emergencyService.js';

const router = Router();

router.get('/stations', async (_req, res, next) => {
  try {
    const data = await getEmergencyStations();
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/centers', async (req, res, next) => {
  try {
    const data = await getEmergencyCenters({
      stationCode: req.query.station,
      trainNumber: req.query.trainNumber,
      category: req.query.category,
    });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

export default router;
