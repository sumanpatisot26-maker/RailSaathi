import { AlertTriangle, Inbox, RefreshCw, WifiOff } from 'lucide-react';
import { API_BASE_URL, IS_DEV } from '../../config/env';

export function LoadingCard({ lines = 4 }) {
  return (
    <div
      className="rounded-2xl border border-slate-800 bg-[#131C31] p-5 animate-pulse"
      role="status"
      aria-label="Loading content"
    >
      <div className="h-5 w-40 rounded bg-slate-700/70" />
      <div className="mt-4 space-y-3">
        {Array.from({ length: lines }).map((_, idx) => (
          <div
            key={idx}
            className="h-4 rounded bg-slate-800"
            style={{ width: `${92 - idx * 11}%` }}
          />
        ))}
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-700 bg-[#131C31]/70 px-5 py-8 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-800 text-slate-400">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-slate-100">{title}</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm text-slate-400">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({
  code,
  status,
  endpoint,
  detail,
  message,
  onRetry,
  hint,
}) {
  const deviceOffline =
    typeof navigator !== 'undefined' && navigator.onLine === false;
  const isOffline = deviceOffline || code === 'OFFLINE';
  const isTransient =
    !isOffline &&
    (code === 'NETWORK_ERROR' ||
      code === 'TIMEOUT' ||
      code === 'TRANSIENT_GATEWAY' ||
      code === 'SERVER_ERROR');
  const Icon = isOffline ? WifiOff : AlertTriangle;
  const diagParts = [];
  if (status) diagParts.push(`HTTP ${status}`);
  if (code) diagParts.push(code);
  if (endpoint) diagParts.push(endpoint);

  return (
    <div
      className="rounded-2xl border border-rose-500/35 bg-rose-950/25 p-5"
      role="alert"
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-300">
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold text-rose-100">
            {isOffline
              ? 'You are offline'
              : isTransient
              ? 'Server connection interrupted'
              : code === 'INVALID_PNR'
              ? 'Invalid PNR format'
              : code === 'PNR_NOT_FOUND'
              ? 'No PNR record found'
              : code === 'INVALID_TRAIN_NUMBER'
              ? 'Invalid train number'
              : code === 'TRAIN_NOT_FOUND'
              ? 'Train not found'
              : code === 'INVALID_BERTH' || code === 'INVALID_COACH_CLASS'
              ? 'Invalid coach or berth'
              : 'Request could not be completed'}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-rose-200/90">{message}</p>
          {hint && <p className="mt-2 text-xs text-slate-300">{hint}</p>}
          {(IS_DEV || isTransient) && diagParts.length > 0 && (
            <p className="mt-2 rounded-lg border border-rose-500/25 bg-[#0B1120]/70 px-2.5 py-1.5 font-mono text-[11px] text-amber-200/90">
              Diagnostic: {diagParts.join(' · ')}
              {detail ? ` — ${detail}` : ''}
              {IS_DEV && isTransient && !API_BASE_URL
                ? ' (Check that server port 5001 is running or set VITE_API_BASE_URL)'
                : ''}
            </p>
          )}
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-100 hover:bg-slate-700 active:scale-[0.99]"
            >
              <RefreshCw className="h-4 w-4" />
              Try again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
