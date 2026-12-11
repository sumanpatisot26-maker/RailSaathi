import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Map as MapIcon, Navigation, Search, Sparkles, TrainFront } from 'lucide-react';
import { apiRequest } from '../api/apiClient';
import { TrainRouteMap } from '../components/map/TrainRouteMap';
import { EmptyState, ErrorState, LoadingCard } from '../components/ui/StateViews';

const SAMPLE_TRAINS = [
  { trainNumber: '12952', label: 'Mumbai Rajdhani' },
  { trainNumber: '18417', label: 'Rajya Rani (Puri-Rourkela)' },
  { trainNumber: '17015', label: 'Visakha Express' },
  { trainNumber: '12837', label: 'Howrah - Puri SF' },
  { trainNumber: '12879', label: 'LTT Mumbai - BBS' },
  { trainNumber: '12101', label: 'LTT - Howrah Jnaneswari' },
];

export function MapPage() {
  const { trainNumber } = useParams();
  const navigate = useNavigate();

  const [trainInput, setTrainInput] = useState(trainNumber || '');
  const [matches, setMatches] = useState([]);
  const [routeData, setRouteData] = useState(null);
  const [loading, setLoading] = useState(Boolean(trainNumber));
  const [error, setError] = useState(null);

  const fetchRoute = useCallback(async (targetTrain) => {
    if (!targetTrain) {
      setRouteData(null);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest(
        `/api/trains/${encodeURIComponent(targetTrain)}/route`
      );
      setRouteData(data);
    } catch (err) {
      setRouteData(null);
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setTrainInput(trainNumber || '');
    setMatches([]);
    fetchRoute(trainNumber);
  }, [trainNumber, fetchRoute]);

  useEffect(() => {
    const q = trainInput.trim();
    if (!q || /^\d{5}$/.test(q) || q === trainNumber) {
      setMatches([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await apiRequest(
          `/api/trains/search?q=${encodeURIComponent(q)}&limit=8`
        );
        setMatches(res.trains || []);
      } catch {
        setMatches([]);
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [trainInput, trainNumber]);

  async function handleSubmit(e) {
    e.preventDefault();
    const cleaned = trainInput.trim();
    if (!cleaned) return;
    if (/^\d{5}$/.test(cleaned)) {
      navigate(`/map/${cleaned}`);
      return;
    }
    try {
      const res = await apiRequest(
        `/api/trains/search?q=${encodeURIComponent(cleaned)}&limit=8`
      );
      const list = res.trains || [];
      if (list.length === 1) {
        navigate(`/map/${list[0].trainNumber}`);
      } else {
        setMatches(list);
      }
    } catch {
      // Ignore transient search errors
    }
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
        {trainNumber && (
          <Link
            to={`/tracking/${trainNumber}`}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 text-xs font-semibold text-sky-300 hover:bg-slate-700"
          >
            <Navigation className="h-3.5 w-3.5" />
            Timeline View
          </Link>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-3 rounded-2xl border border-slate-800 bg-[#131C31] p-4"
      >
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <TrainFront className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={trainInput}
              onChange={(e) => setTrainInput(e.target.value)}
              placeholder="Search train no. or name for map (e.g. 17015, Visakha, LTT)"
              aria-label="Train number or name for route map"
              className="min-h-[48px] w-full rounded-xl border border-slate-700 bg-[#0B1120] pl-11 pr-4 text-base font-semibold text-slate-50 placeholder:text-sm placeholder:font-normal placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            <Search className="h-4 w-4" />
            Show Map
          </button>
        </div>

        {matches.length > 0 && (
          <div className="grid gap-2 sm:grid-cols-2">
            {matches.map((t) => (
              <button
                key={t.trainNumber}
                type="button"
                onClick={() => navigate(`/map/${t.trainNumber}`)}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-700 bg-[#0B1120] px-3 py-2 text-left text-xs hover:border-amber-400"
              >
                <span className="truncate font-semibold text-slate-100">
                  <strong className="text-amber-300 tabular-nums">{t.trainNumber}</strong> ·{' '}
                  {t.trainName}
                </span>
                <span className="shrink-0 text-slate-400">
                  {t.from.code}→{t.to.code}
                </span>
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            Popular routes:
          </span>
          {SAMPLE_TRAINS.map((sample) => (
            <button
              key={sample.trainNumber}
              type="button"
              onClick={() => navigate(`/map/${sample.trainNumber}`)}
              className="min-h-[34px] rounded-lg border border-slate-700 bg-[#0B1120] px-2.5 py-1 text-xs font-semibold text-slate-200 hover:border-amber-500/60 hover:text-amber-300 tabular-nums"
            >
              {sample.trainNumber} · {sample.label}
            </button>
          ))}
        </div>
      </form>

      {!trainNumber && !loading && !error && (
        <EmptyState
          icon={MapIcon}
          title="View any train route on OpenStreetMap"
          description="Search by train name (Visakha, LTT, Rajdhani) or 5-digit number to see all stations and live train position."
          action={
            <button
              type="button"
              onClick={() => navigate('/map/17015')}
              className="min-h-[44px] rounded-xl bg-amber-500/15 px-4 py-2 text-sm font-semibold text-amber-300 hover:bg-amber-500/25"
            >
              Open 17015 (Visakha Express) Map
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
          hint="Try searching a train name like Visakha, LTT, Rajdhani, or enter a 5-digit number like 17015 or 12879."
          onRetry={() => fetchRoute(trainNumber)}
        />
      )}

      {!loading && !error && routeData && <TrainRouteMap routeData={routeData} />}
    </div>
  );
}
