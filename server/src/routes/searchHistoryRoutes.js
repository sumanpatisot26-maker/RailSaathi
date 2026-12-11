import { Router } from 'express';
import {
  clearRecentSearches,
  getRecentSearches,
  saveRecentSearch,
} from '../services/recentSearchService.js';

const router = Router();

router.get('/recent', async (req, res, next) => {
  try {
    const clientId = req.header('x-client-id') || 'guest';
    const result = await getRecentSearches(clientId);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/recent', async (req, res, next) => {
  try {
    const clientId = req.header('x-client-id') || 'guest';
    const saved = await saveRecentSearch(clientId, req.body || {});
    res.status(201).json({ item: saved });
  } catch (err) {
    next(err);
  }
});

router.delete('/recent', async (req, res, next) => {
  try {
    const clientId = req.header('x-client-id') || 'guest';
    await clearRecentSearches(clientId);
    res.json({ cleared: true });
  } catch (err) {
    next(err);
  }
});

export default router;
