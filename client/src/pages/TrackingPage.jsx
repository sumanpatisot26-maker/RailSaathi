import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Navigation, Search, Sparkles, TrainFront } from 'lucide-react';
import { trainService } from '../services/railApiService';
import { LiveTrackingView } from '../components/tracking/LiveTrackingView';
import { EmptyState, ErrorState, LoadingCard } from '../components/ui/StateViews';

const SAMPLE_TRAINS = [
  { trainNumber: '12952', label: 'Mumbai Rajdhani' },
  { trainNumber: '12302', label: 'Howrah Rajdhani' },
  { trainNumber: '12627', label: 'Karnataka Exp' },
  { trainNumber: '22436', label: 'Vande Bharat' },
];

export function TrackingPage() {
  const { trainNumber } = useParams();
  const navigate = useNavigate();

  const [trainInput, setTrainInput] = useState(trainNumber || '');
  const [tracking, setTracking] = useState(null);
  const [loading, setLoading] = useState(Boolean(trainNumber));
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const fetchTracking = useCallback(async (targetTrain, { isRefresh = false } = {}) => {
    if (!targetTrain) {
      setTracking(null);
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
      const data = await trainService.getLiveTracking(targetTrain);
      setTracking(data);
    } catch (err) {
      setTracking(null);
      setError(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    setTrainInput(trainNumber || '');
    fetchTracking(trainNumber);
  }, [trainNumber, fetchTracking]);

  function handleSubmit(e) {
    e.preventDefault();
    const cleaned = trainInput.replace(/\D/g, '').slice(0, 5);
    if (!cleaned) return;
    navigate(`/tracking/${cleaned}`);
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
            to={`/book-train?trainNumber=${encodeURIComponent(trainNumber)}`}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 text-xs font-extrabold text-slate-950 hover:bg-amber-400"
          >
            <TrainFront className="h-3.5 w-3.5" />
            Book Train Ticket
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
              type="text"
              inputMode="numeric"
              maxLength={5}
              value={trainInput}
              onChange={(e) => setTrainInput(e.target.value.replace(/\D/g, '').slice(0, 5))}
              placeholder="Enter 5-digit train number (e.g. 12952)"
              aria-label="5-digit train number"
              className="min-h-[48px] w-full rounded-xl border border-slate-700 bg-[#0B1120] pl-11 pr-4 text-base font-semibold tracking-wider text-slate-50 placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-500 focus:border-amber-400 focus:outline-none tabular-nums"
            />
          </div>
          <button
            type="submit"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            <Search className="h-4 w-4" />
            Track Train
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            Demo trains:
          </span>
          {SAMPLE_TRAINS.map((sample) => (
            <button
              key={sample.trainNumber}
              type="button"
              onClick={() => navigate(`/tracking/${sample.trainNumber}`)}
              className="min-h-[34px] rounded-lg border border-slate-700 bg-[#0B1120] px-2.5 py-1 text-xs font-semibold text-slate-200 hover:border-amber-500/60 hover:text-amber-300 tabular-nums"
            >
              {sample.trainNumber} · {sample.label}
            </button>
          ))}
        </div>
      </form>

      {!trainNumber && !loading && !error && (
        <EmptyState
          icon={Navigation}
          title="Track any live train"
          description="See current running location, delay status, previous and next station ETAs, and the complete station timeline."
          action={
            <button
              type="button"
              onClick={() => navigate('/tracking/12952')}
              className="min-h-[44px] rounded-xl bg-amber-500/15 px-4 py-2 text-sm font-semibold text-amber-300 hover:bg-amber-500/25"
            >
              Track 12952 (Mumbai Tejas Rajdhani)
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
            error.code === 'TRAIN_NOT_FOUND'
              ? 'Demo trains available: 12952, 12302, 12627, 22436, 12860, 12009.'
              : undefined
          }
          onRetry={() => fetchTracking(trainNumber)}
        />
      )}

      {!loading && !error && tracking && (
        <LiveTrackingView
          tracking={tracking}
          refreshing={refreshing}
          onRefresh={() => fetchTracking(trainNumber, { isRefresh: true })}
        />
      )}
    </div>
  );
}
