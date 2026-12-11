import { Router } from 'express';
import {
  getFestivals,
  validateFestivalPromo,
} from '../services/festivalsService.js';

const router = Router();

router.get('/', (req, res) => {
  const data = getFestivals({
    q: req.query.q,
    region: req.query.region || 'ALL',
    state: req.query.state,
  });
  res.json(data);
});

router.post('/validate', (req, res, next) => {
  try {
    const promo = validateFestivalPromo({
      promoCode: req.body?.promoCode,
      baseAmount: req.body?.baseAmount ?? 500,
    });
    if (!promo) {
      return res.status(400).json({
        error: 'MISSING_PROMO',
        message: 'Enter a festival coupon code (e.g. RATHYATRA25 or SANKRANTI20).',
      });
    }
    return res.json({ valid: true, offer: promo });
  } catch (err) {
    return next(err);
  }
});

export default router;
