import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Search, Sparkles } from 'lucide-react';
import { apiRequest } from '../api/apiClient';
import { CoachLayoutDiagram } from '../components/seats/CoachLayoutDiagram';
import { ErrorState, LoadingCard } from '../components/ui/StateViews';

const COACH_CLASSES = [
  { code: '2A', label: '2A · AC 2 Tier', defaultCoach: 'A2' },
  { code: '3A', label: '3A · AC 3 Tier', defaultCoach: 'B4' },
  { code: 'SL', label: 'SL · Sleeper', defaultCoach: 'S5' },
  { code: 'CC', label: 'CC · Chair Car', defaultCoach: 'C3' },
];

const QUICK_PRESETS = [
  { travelClass: '2A', coach: 'A2', berth: '21', label: 'A2 · 21 (LB)' },
  { travelClass: '3A', coach: 'B4', berth: '39', label: 'B4 · 39 (SL)' },
  { travelClass: 'SL', coach: 'S5', berth: '50', label: 'S5 · 50 (MB)' },
  { travelClass: 'CC', coach: 'C3', berth: '45', label: 'C3 · 45 (WS)' },
];

export function SeatViewPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const initialClass = (searchParams.get('class') || '2A').toUpperCase();
  const initialCoach = searchParams.get('coach') || 'A2';
  const initialBerth = searchParams.get('berth') || '21';

  const [travelClass, setTravelClass] = useState(initialClass);
  const [coachCode, setCoachCode] = useState(initialCoach);
  const [berthInput, setBerthInput] = useState(initialBerth);

  const [layout, setLayout] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadLayout = useCallback(async (cls, coach, berth) => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ class: cls, coach });
      if (berth !== '') qs.set('berth', berth);
      const data = await apiRequest(`/api/trains/coach-layout?${qs.toString()}`);
      setLayout(data);
    } catch (err) {
      setLayout(null);
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const cls = (searchParams.get('class') || '2A').toUpperCase();
    const coach = searchParams.get('coach') || 'A2';
    const berth = searchParams.get('berth') ?? '21';
    setTravelClass(cls);
    setCoachCode(coach);
    setBerthInput(berth);
    loadLayout(cls, coach, berth);
  }, [searchParams, loadLayout]);

  function applySelection(nextClass, nextCoach, nextBerth) {
    const params = { class: nextClass, coach: nextCoach };
    if (nextBerth !== '') params.berth = String(nextBerth);
    setSearchParams(params);
  }

  function handleSubmit(e) {
    e.preventDefault();
    applySelection(travelClass, coachCode || 'A2', berthInput.trim());
  }

  function handleClassSwitch(clsOption) {
    setTravelClass(clsOption.code);
    setCoachCode(clsOption.defaultCoach);
    applySelection(clsOption.code, clsOption.defaultCoach, berthInput.trim());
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

      <section className="space-y-4 rounded-2xl border border-slate-800 bg-[#131C31] p-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {COACH_CLASSES.map((item) => (
            <button
              key={item.code}
              type="button"
              onClick={() => handleClassSwitch(item)}
              className={`min-h-[44px] rounded-xl border px-3 text-xs font-bold transition ${
                travelClass === item.code
                  ? 'border-amber-400 bg-amber-500 text-slate-950'
                  : 'border-slate-700 bg-[#0B1120] text-slate-300 hover:border-slate-500'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="grid gap-2.5 sm:grid-cols-[1fr_1fr_auto]">
          <div>
            <label
              htmlFor="coach-input"
              className="mb-1 block text-xs font-medium text-slate-400"
            >
              Coach
            </label>
            <input
              id="coach-input"
              type="text"
              maxLength={4}
              value={coachCode}
              onChange={(e) => setCoachCode(e.target.value.toUpperCase())}
              placeholder="e.g. A2"
              className="min-h-[46px] w-full rounded-xl border border-slate-700 bg-[#0B1120] px-3.5 text-sm font-bold text-slate-100 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="berth-input"
              className="mb-1 block text-xs font-medium text-slate-400"
            >
              Berth / Seat No.
            </label>
            <input
              id="berth-input"
              type="text"
              inputMode="numeric"
              maxLength={2}
              value={berthInput}
              onChange={(e) => setBerthInput(e.target.value.replace(/\D/g, '').slice(0, 2))}
              placeholder="e.g. 21"
              className="min-h-[46px] w-full rounded-xl border border-slate-700 bg-[#0B1120] px-3.5 text-sm font-bold text-slate-100 focus:border-amber-400 focus:outline-none tabular-nums"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 text-sm font-bold text-slate-950 hover:bg-amber-400"
            >
              <Search className="h-4 w-4" />
              Find Berth
            </button>
          </div>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            Sample berths:
          </span>
          {QUICK_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() =>
                applySelection(preset.travelClass, preset.coach, preset.berth)
              }
              className="min-h-[34px] rounded-lg border border-slate-700 bg-[#0B1120] px-2.5 py-1 text-xs font-semibold text-slate-200 hover:border-amber-500/60 hover:text-amber-300 tabular-nums"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </section>

      {loading && <LoadingCard lines={6} />}

      {!loading && error && (
        <ErrorState
          code={error.code}
          status={error.status}
          endpoint={error.endpoint}
          detail={error.detail}
          message={error.message}
          onRetry={() => loadLayout(travelClass, coachCode, berthInput)}
        />
      )}

      {!loading && !error && layout && (
        <CoachLayoutDiagram
          layout={layout}
          onSelectSeat={(seatNumber) =>
            applySelection(layout.travelClass, layout.coachCode, seatNumber)
          }
        />
      )}
    </div>
  );
}
