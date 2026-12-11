export function StatusPill({ status, category }) {
  const normalized = (category || status || '').toUpperCase();

  let styles = 'border-slate-600 bg-slate-800 text-slate-200';
  if (
    normalized.startsWith('CNF') ||
    normalized === 'CONFIRMED' ||
    normalized === 'ON TIME'
  ) {
    styles = 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300';
  } else if (normalized.startsWith('RAC')) {
    styles = 'border-sky-500/40 bg-sky-500/15 text-sky-300';
  } else if (normalized.includes('WL') || normalized.startsWith('+')) {
    styles = 'border-rose-500/40 bg-rose-500/15 text-rose-300';
  }

  return (
    <span
      className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-bold tracking-wide tabular-nums ${styles}`}
    >
      {status}
    </span>
  );
}
