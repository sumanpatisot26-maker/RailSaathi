import { Router } from 'express';
import { getPnrStatus } from '../services/trainService.js';
import { saveRecentSearch } from '../services/recentSearchService.js';
import { env } from '../config/env.js';
import { withApiCache } from '../utils/ttlCache.js';

const router = Router();

router.get('/:pnr', async (req, res, next) => {
  try {
    const result = await withApiCache(
      `pnr:${String(req.params.pnr || '').trim()}`,
      env.cacheTtlSeconds * 1000,
      () => getPnrStatus(req.params.pnr),
      res
    );
    const clientId = req.header('x-client-id');
    const leadStatus = result.passengers?.[0]?.currentStatus || '';

    if (clientId) {
      await saveRecentSearch(clientId, {
        searchType: 'pnr',
        query: result.pnr,
        summary: `${result.trainNumber} · ${result.trainName} (${result.boardingStation.code} → ${result.destinationStation.code})`,
        badge: leadStatus,
      });
    }

    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
