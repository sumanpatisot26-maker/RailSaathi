import { Router } from 'express';
import { optionalAuth, requireAuth } from '../middleware/authMiddleware.js';
import {
  getMonetizationDashboard,
  MONETIZATION_PLANS,
  trackUsageActivity,
  upgradeUserPlan,
} from '../services/monetizationService.js';

const router = Router();

router.get('/plans', (_req, res) => {
  res.json({
    plans: MONETIZATION_PLANS,
    isDemo: true,
    dataLabel: 'Demo Checkout',
  });
});

router.get('/dashboard', optionalAuth, async (req, res, next) => {
  try {
    const data = await getMonetizationDashboard(req.user?.id || null);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.post('/upgrade', requireAuth, async (req, res, next) => {
  try {
    const data = await upgradeUserPlan({
      userId: req.user.id,
      planId: req.body?.planId,
      paymentMethod: req.body?.paymentMethod,
      upiId: req.body?.upiId,
      promoCode: req.body?.promoCode,
    });
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
});

router.post('/usage', optionalAuth, async (req, res, next) => {
  try {
    const data = await trackUsageActivity({
      userId: req.user?.id || null,
      eventType: req.body?.eventType,
      label: req.body?.label,
    });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

export default router;
