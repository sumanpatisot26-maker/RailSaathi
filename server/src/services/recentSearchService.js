import { isDbConnected } from '../config/db.js';
import { RecentSearch } from '../models/RecentSearch.js';

const MAX_RECENT_ITEMS = 8;
const memoryStore = new Map();

function getMemoryList(clientId) {
  if (!memoryStore.has(clientId)) {
    memoryStore.set(clientId, []);
  }
  return memoryStore.get(clientId);
}

export async function getRecentSearches(clientId) {
  if (!clientId) return { items: [], storage: 'none' };

  if (isDbConnected()) {
    const items = await RecentSearch.find({ clientId })
      .sort({ searchedAt: -1 })
      .limit(MAX_RECENT_ITEMS)
      .lean();
    return { items, storage: 'mongodb' };
  }

  const items = [...getMemoryList(clientId)]
    .sort((a, b) => new Date(b.searchedAt) - new Date(a.searchedAt))
    .slice(0, MAX_RECENT_ITEMS);
  return { items, storage: 'memory-fallback' };
}

export async function saveRecentSearch(clientId, payload) {
  if (!clientId) return null;

  const searchType = payload.searchType === 'train' ? 'train' : 'pnr';
  const query = String(payload.query || '').trim();
  const summary = String(payload.summary || query).trim();
  const badge = String(payload.badge || '').trim();

  if (!query) return null;

  if (isDbConnected()) {
    const doc = await RecentSearch.findOneAndUpdate(
      { clientId, searchType, query },
      {
        $set: {
          summary,
          badge,
          searchedAt: new Date(),
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean();

    const overflow = await RecentSearch.find({ clientId })
      .sort({ searchedAt: -1 })
      .skip(MAX_RECENT_ITEMS)
      .select('_id')
      .lean();

    if (overflow.length > 0) {
      await RecentSearch.deleteMany({ _id: { $in: overflow.map((d) => d._id) } });
    }

    return doc;
  }

  const list = getMemoryList(clientId).filter(
    (item) => !(item.searchType === searchType && item.query === query)
  );
  const entry = {
    _id: `${searchType}-${query}`,
    clientId,
    searchType,
    query,
    summary,
    badge,
    searchedAt: new Date().toISOString(),
  };
  list.unshift(entry);
  memoryStore.set(clientId, list.slice(0, MAX_RECENT_ITEMS));
  return entry;
}

export async function clearRecentSearches(clientId) {
  if (!clientId) return;

  if (isDbConnected()) {
    await RecentSearch.deleteMany({ clientId });
    return;
  }

  memoryStore.set(clientId, []);
}
