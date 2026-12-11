import { API_BASE_URL, ENABLE_DEMO_FALLBACK } from '../config/env';
import { resolveClientDemoFallback } from '../utils/offlineFallback';

const BASE_TIMEOUT_MS = 18000;
const SLOW_TIMEOUT_MS = 28000;
const CLIENT_ID_KEY = 'railsaathi_client_id';
const CACHE_PREFIX = 'railsaathi_get_cache_v1:';
const CACHE_INDEX_KEY = 'railsaathi_get_cache_index_v1';
const MAX_CACHED_ENDPOINTS = 35;
export const AUTH_TOKEN_KEY = 'railsaathi_auth_token';

function isDeviceOffline() {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

function getAdaptiveTimeoutMs() {
  if (typeof navigator === 'undefined') return BASE_TIMEOUT_MS;
  const conn =
    navigator.connection ||
    navigator.mozConnection ||
    navigator.webkitConnection;
  if (conn?.saveData || conn?.effectiveType === '2g' || conn?.effectiveType === 'slow-2g') {
    return SLOW_TIMEOUT_MS;
  }
  return BASE_TIMEOUT_MS;
}

function readCachedGet(path) {
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${path}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.data || null;
  } catch {
    return null;
  }
}

function writeCachedGet(path, data) {
  try {
    if (path.startsWith('/api/auth/')) return;
    localStorage.setItem(
      `${CACHE_PREFIX}${path}`,
      JSON.stringify({ savedAt: Date.now(), data })
    );
    const idxRaw = localStorage.getItem(CACHE_INDEX_KEY);
    const idx = idxRaw ? JSON.parse(idxRaw) : [];
    const next = [path, ...idx.filter((p) => p !== path)];
    while (next.length > MAX_CACHED_ENDPOINTS) {
      const oldest = next.pop();
      localStorage.removeItem(`${CACHE_PREFIX}${oldest}`);
    }
    localStorage.setItem(CACHE_INDEX_KEY, JSON.stringify(next));
  } catch {
    // Ignore localStorage quota limits gracefully
  }
}

function notifyNetworkEvent(name) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(name));
  }
}

export function getClientId() {
  let id = localStorage.getItem(CLIENT_ID_KEY);
  if (!id) {
    id =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `rs-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(CLIENT_ID_KEY, id);
  }
  return id;
}

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'UNKNOWN', endpoint = '', detail = '' } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.endpoint = endpoint;
    this.detail = detail;
  }
}

async function fetchOnce(path, options, token, timeoutMs) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'x-client-id': getClientId(),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });

    const contentType = response.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');
    const data = isJson ? await response.json().catch(() => ({})) : {};

    if (!response.ok) {
      if (response.status >= 500 || !isJson) {
        throw new ApiError(
          data.message || 'Server gateway temporarily unreachable.',
          {
            status: response.status,
            code: 'TRANSIENT_GATEWAY',
            endpoint: path,
            detail: !isJson ? `Non-JSON (${contentType || 'unknown'})` : 'Upstream 5xx',
          }
        );
      }
      throw new ApiError(data.message || 'Request could not be completed.', {
        status: response.status,
        code: data.error || 'SERVER_ERROR',
        endpoint: path,
      });
    }

    if (!isJson) {
      throw new ApiError('Unexpected non-JSON response from API endpoint.', {
        status: response.status,
        code: 'TRANSIENT_GATEWAY',
        endpoint: path,
        detail: `Content-Type: ${contentType || 'none'}`,
      });
    }

    return data;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function apiRequest(path, options = {}) {
  const method = String(options.method || 'GET').toUpperCase();
  const isSafeGet = method === 'GET';

  if (isDeviceOffline()) {
    if (ENABLE_DEMO_FALLBACK) {
      const fallback =
        (isSafeGet ? readCachedGet(path) : null) ||
        resolveClientDemoFallback(path, options);
      if (fallback) {
        notifyNetworkEvent('railsaathi:cache-hit');
        return { ...fallback, _fromOfflineCache: true };
      }
    }
    throw new ApiError(
      'You are offline. Reconnect to mobile data or Wi-Fi and tap Try again.',
      { status: 0, code: 'OFFLINE', endpoint: path }
    );
  }

  const token =
    typeof localStorage !== 'undefined'
      ? localStorage.getItem(AUTH_TOKEN_KEY)
      : null;
  const timeoutMs = getAdaptiveTimeoutMs();
  const maxAttempts = isSafeGet ? 2 : 1;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const data = await fetchOnce(path, options, token, timeoutMs);
      if (isSafeGet) {
        writeCachedGet(path, data);
        notifyNetworkEvent('railsaathi:live-hit');
      }
      return data;
    } catch (err) {
      const isTransient =
        !(err instanceof ApiError) ||
        err.status === 0 ||
        err.status >= 500 ||
        err.code === 'TRANSIENT_GATEWAY';

      if (attempt < maxAttempts && isTransient) {
        await new Promise((r) => setTimeout(r, 450));
        continue;
      }

      if (ENABLE_DEMO_FALLBACK && isTransient) {
        const fallback =
          (isSafeGet ? readCachedGet(path) : null) ||
          resolveClientDemoFallback(path, options);
        if (fallback) {
          notifyNetworkEvent('railsaathi:cache-hit');
          return { ...fallback, _fromOfflineCache: true };
        }
      }

      if (err instanceof ApiError) {
        if (isDeviceOffline()) {
          throw new ApiError(
            'You are offline. Reconnect to internet and tap Try again.',
            { status: 0, code: 'OFFLINE', endpoint: path }
          );
        }
        throw err;
      }

      if (isDeviceOffline()) {
        throw new ApiError(
          'You are offline. Reconnect to internet and tap Try again.',
          { status: 0, code: 'OFFLINE', endpoint: path }
        );
      }

      if (err?.name === 'AbortError') {
        throw new ApiError(
          'Slow connection timed out. Tap Try again or enable 2G Lite Mode.',
          { status: 0, code: 'TIMEOUT', endpoint: path, detail: `Timeout after ${timeoutMs}ms` }
        );
      }

      throw new ApiError(
        'Live connection interrupted while talking to server. Tap Try again.',
        { status: 0, code: 'NETWORK_ERROR', endpoint: path, detail: err?.message || '' }
      );
    }
  }

  return {};
}
