const DEFAULT_MAX_ENTRIES = 250;

class TtlCache {
  constructor(maxEntries = DEFAULT_MAX_ENTRIES) {
    this.maxEntries = maxEntries;
    this.store = new Map();
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  set(key, value, ttlMs = 30000) {
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }
    this.store.set(key, {
      value,
      expiresAt: Date.now() + Math.max(1000, Number(ttlMs) || 30000),
    });
  }

  del(key) {
    this.store.delete(key);
  }

  clear() {
    this.store.clear();
  }
}

export const apiCache = new TtlCache();

export async function withApiCache(key, ttlMs, loaderFn, res = null) {
  const cached = apiCache.get(key);
  if (cached !== null) {
    if (res) res.setHeader('X-Cache', 'HIT');
    return cached;
  }
  const value = await loaderFn();
  apiCache.set(key, value, ttlMs);
  if (res) res.setHeader('X-Cache', 'MISS');
  return value;
}
