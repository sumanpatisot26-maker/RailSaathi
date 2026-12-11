import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Search, TicketCheck } from 'lucide-react';
import { apiRequest } from '../api/apiClient';
import { PnrDetailsCard } from '../components/pnr/PnrDetailsCard';
import { EmptyState, ErrorState, LoadingCard } from '../components/ui/StateViews';

export function PnrStatusPage() {
  const { pnr } = useParams();
  const navigate = useNavigate();

  const [pnrInput, setPnrInput] = useState(pnr || '');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(Boolean(pnr));
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const fetchPnr = useCallback(async (targetPnr, { isRefresh = false } = {}) => {
    if (!targetPnr) {
      setData(null);
      setError(null);
      setLoading(false);
      return;
    }

    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const result = await apiRequest(`/api/pnr/${encodeURIComponent(targetPnr)}`);
      setData(result);
    } catch (err) {
      setData(null);
      setError(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    setPnrInput(pnr || '');
    fetchPnr(pnr);
  }, [pnr, fetchPnr]);

  function handleLookup(e) {
    e.preventDefault();
    const cleaned = pnrInput.replace(/\D/g, '');
    if (!cleaned) return;
    navigate(`/pnr/${cleaned}`);
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-slate-300 hover:text-amber-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
      </div>

      <form
        onSubmit={handleLookup}
        className="flex flex-col gap-2.5 rounded-2xl border border-slate-800 bg-[#131C31] p-4 sm:flex-row"
      >
        <div className="relative flex-1">
          <TicketCheck className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            inputMode="numeric"
            maxLength={10}
            value={pnrInput}
            onChange={(e) => setPnrInput(e.target.value.replace(/\D/g, '').slice(0, 10))}
            placeholder="Enter 10-digit PNR"
            aria-label="10-digit PNR number"
            className="min-h-[48px] w-full rounded-xl border border-slate-700 bg-[#0B1120] pl-11 pr-4 text-base font-semibold tracking-wider text-slate-50 placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-500 focus:border-amber-400 focus:outline-none tabular-nums"
          />
        </div>
        <button
          type="submit"
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 text-sm font-bold text-slate-950 hover:bg-amber-400"
        >
          <Search className="h-4 w-4" />
          Check Status
        </button>
      </form>

      {!pnr && !loading && !error && (
        <EmptyState
          icon={TicketCheck}
          title="Enter a 10-digit PNR"
          description="Check booking status, current CNF/RAC/WL position, coach, berth type, and chart preparation."
          action={
            <button
              type="button"
              onClick={() => navigate('/pnr/4218593041')}
              className="min-h-[44px] rounded-xl bg-amber-500/15 px-4 py-2 text-sm font-semibold text-amber-300 hover:bg-amber-500/25"
            >
              Load Sample PNR (4218593041)
            </button>
          }
        />
      )}

      {loading && <LoadingCard lines={6} />}

      {!loading && error && (
        <ErrorState
          code={error.code}
          status={error.status}
          endpoint={error.endpoint}
          detail={error.detail}
          message={error.message}
          hint={
            error.code === 'PNR_NOT_FOUND'
              ? 'Demo PNRs available: 4218593041 (CNF), 6503184920 (RAC), 8194027563 (WL), 2947105832 (CC).'
              : undefined
          }
          onRetry={() => fetchPnr(pnr)}
        />
      )}

      {!loading && !error && data && (
        <div className="space-y-4">
          <PnrDetailsCard
            pnrData={data}
            refreshing={refreshing}
            onRefresh={() => fetchPnr(pnr, { isRefresh: true })}
          />
          <div className="glass-colorful flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-400/35 p-4">
            <div>
              <p className="text-sm font-extrabold text-cyan-200">
                Need Station Waiting Hall ({data.travelClass})?
              </p>
              <p className="text-xs text-slate-300">
                Use PNR <strong className="text-amber-300">{data.pnr}</strong> to reserve your AC
                or Sleeper Class Station Waiting Hall entry pass.
              </p>
            </div>
            <Link
              to={`/waiting-hall?pnr=${encodeURIComponent(data.pnr)}&station=${encodeURIComponent(
                data.boardingStation?.code || 'NDLS'
              )}`}
              className="inline-flex min-h-[40px] items-center rounded-xl bg-gradient-to-r from-cyan-400 to-amber-300 px-4 text-xs font-extrabold text-slate-950"
            >
              Book Waiting Hall Pass
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
