import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Compass,
  Map as MapIcon,
  Navigation,
  Search,
  Sparkles,
  Square,
  TicketCheck,
  TrainFront,
  Trash2,
  Volume2,
} from 'lucide-react';
import { apiRequest } from '../api/apiClient';
import { DemoBadge } from '../components/ui/DemoBadge';
import { HighlightCarousel } from '../components/ui/HighlightCarousel';
import { TrainVoiceOverBar } from '../components/ui/TrainVoiceOverBar';
import { EmptyState, ErrorState, LoadingCard } from '../components/ui/StateViews';
import { StatusPill } from '../components/ui/StatusPill';
import { useNetworkStatus } from '../context/NetworkContext';
import { useTrainVoiceOver } from '../hooks/useTrainVoiceOver';

const SAMPLE_PNRS = [
  { pnr: '4218593041', label: '12952 · CNF' },
  { pnr: '6503184920', label: '12302 · RAC' },
  { pnr: '8194027563', label: '12627 · WL' },
  { pnr: '2947105832', label: '22436 · CC' },
];

export function HomePage() {
  const navigate = useNavigate();
  const voice = useTrainVoiceOver();
  const { liteMode } = useNetworkStatus();
  const [searchMode, setSearchMode] = useState('pnr');
  const [pnrInput, setPnrInput] = useState('');
  const [pnrValidationError, setPnrValidationError] = useState('');

  const [trainQuery, setTrainQuery] = useState('');
  const [trains, setTrains] = useState([]);
  const [trainCounts, setTrainCounts] = useState({ totalCount: 0, catalogSize: 0 });
  const [trainLimit, setTrainLimit] = useState(25);
  const [trainsLoading, setTrainsLoading] = useState(false);
  const [trainsError, setTrainsError] = useState(null);

  const [recentSearches, setRecentSearches] = useState([]);
  const [recentLoading, setRecentLoading] = useState(true);

  const loadRecentSearches = useCallback(async () => {
    setRecentLoading(true);
    try {
      const data = await apiRequest('/api/searches/recent');
      setRecentSearches(data.items || []);
    } catch {
      setRecentSearches([]);
    } finally {
      setRecentLoading(false);
    }
  }, []);

  const loadTrains = useCallback(async (queryText, limitCount = 25) => {
    setTrainsLoading(true);
    setTrainsError(null);
    try {
      const data = await apiRequest(
        `/api/trains/search?q=${encodeURIComponent(queryText || '')}&limit=${limitCount}`
      );
      setTrains(data.trains || []);
      setTrainCounts({
        totalCount: data.totalCount ?? (data.trains?.length || 0),
        catalogSize: data.catalogSize ?? (data.trains?.length || 0),
      });
    } catch (err) {
      setTrainsError(err);
    } finally {
      setTrainsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRecentSearches();
  }, [loadRecentSearches]);

  useEffect(() => {
    if (searchMode === 'train') {
      loadTrains(trainQuery, trainLimit);
    }
  }, [searchMode, trainQuery, trainLimit, loadTrains]);

  function handlePnrSubmit(e) {
    e.preventDefault();
    const cleaned = pnrInput.replace(/\D/g, '');
    if (!/^\d{10}$/.test(cleaned)) {
      setPnrValidationError('Enter a valid 10-digit PNR number (digits only).');
      return;
    }
    setPnrValidationError('');
    navigate(`/pnr/${cleaned}`);
  }

  function handleTrainSelect(train) {
    navigate(`/tracking/${train.trainNumber}`);
  }

  async function handleClearHistory() {
    try {
      await apiRequest('/api/searches/recent', { method: 'DELETE' });
      setRecentSearches([]);
    } catch {
      // Ignore clear failure gracefully
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
      <div className="lg:col-span-2">
        <HighlightCarousel />
      </div>

      <section className="glass-colorful rounded-2xl border border-indigo-400/30 p-5 shadow-lg shadow-indigo-950/35">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-extrabold tracking-tight text-gradient-aurora sm:text-2xl">
            Check PNR &amp; Train Status
          </h1>
          <DemoBadge />
        </div>
        <p className="mt-1.5 text-sm text-cyan-100/85">
          Colourful, fast rail companion with AI Voice-Over in 15+ languages.
        </p>

        <div
          role="tablist"
          aria-label="Search mode"
          className="mt-4 grid grid-cols-3 gap-1.5 rounded-xl bg-[#0B1120] p-1 border border-slate-800"
        >
          <button
            type="button"
            role="tab"
            aria-selected={searchMode === 'pnr'}
            onClick={() => setSearchMode('pnr')}
            className={`min-h-[44px] rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
              searchMode === 'pnr'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:text-slate-100'
            }`}
          >
            10-Digit PNR
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={searchMode === 'train'}
            onClick={() => setSearchMode('train')}
            className={`min-h-[44px] rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
              searchMode === 'train'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:text-slate-100'
            }`}
          >
            Train No. / Name
          </button>
          <Link
            to="/book-train"
            className="flex min-h-[44px] items-center justify-center gap-1 rounded-lg bg-gradient-to-r from-cyan-400/20 to-amber-500/20 border border-cyan-400/40 text-xs sm:text-sm font-extrabold text-cyan-200 hover:from-cyan-400/30 hover:to-amber-500/30 transition-colors"
          >
            <TicketCheck className="h-3.5 w-3.5 shrink-0" />
            <span>Book Train</span>
          </Link>
        </div>

        {searchMode === 'pnr' ? (
          <form onSubmit={handlePnrSubmit} className="mt-4 space-y-3" noValidate>
            <div>
              <label htmlFor="pnr-input" className="sr-only">
                10-digit PNR number
              </label>
              <div className="relative">
                <TicketCheck className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  id="pnr-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={10}
                  value={pnrInput}
                  onChange={(e) => {
                    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
                    setPnrInput(digitsOnly);
                    if (pnrValidationError) setPnrValidationError('');
                  }}
                  placeholder="Enter 10-digit PNR (e.g. 4218593041)"
                  className="min-h-[52px] w-full rounded-xl border border-slate-700 bg-[#0B1120] pl-11 pr-4 text-lg font-semibold tracking-wider text-slate-50 placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-500 focus:border-amber-400 focus:outline-none tabular-nums"
                />
              </div>
              {pnrValidationError && (
                <p className="mt-2 text-sm font-medium text-rose-400" role="alert">
                  {pnrValidationError}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 text-base font-bold text-slate-950 transition hover:bg-amber-400 active:scale-[0.99]"
            >
              <Search className="h-5 w-5" />
              Check PNR Status
            </button>

            <div className="pt-1">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-slate-400">
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                Try sample PNRs (Demo data):
              </p>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_PNRS.map((sample) => (
                  <button
                    key={sample.pnr}
                    type="button"
                    onClick={() => navigate(`/pnr/${sample.pnr}`)}
                    className="min-h-[38px] rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-amber-500/60 hover:text-amber-300 tabular-nums"
                  >
                    {sample.pnr} · <span className="text-amber-400">{sample.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </form>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="relative">
              <TrainFront className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={trainQuery}
                onChange={(e) => {
                  setTrainQuery(e.target.value);
                  setTrainLimit(25);
                }}
                placeholder="Search train no., name, station, or state (e.g. Odisha, Assam, Manipur)"
                className="min-h-[50px] w-full rounded-xl border border-slate-700 bg-[#0B1120] pl-11 pr-4 text-base text-slate-50 placeholder:text-sm placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {[
                  'All',
                  'Vande Bharat',
                  'Amrit Bharat',
                  'Rajdhani',
                  'Shatabdi',
                  'Duronto',
                  'Tejas',
                  'Gatimaan',
                  'Garib Rath',
                  'Humsafar',
                  'Sampark Kranti',
                  'Antyodaya',
                  'Uday',
                  'Luxury',
                  'Superfast',
                  'Local',
                ].map(
                  (tag) => {
                    const isAll = tag === 'All';
                    const active = isAll
                      ? trainQuery.trim() === ''
                      : trainQuery.toLowerCase() === tag.toLowerCase();
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => {
                          setTrainQuery(isAll ? '' : tag);
                          setTrainLimit(25);
                        }}
                        className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                          active
                            ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                            : 'border-slate-700 bg-[#0B1120] text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  }
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-slate-400">Popular:</span>
                {['Andhra Pradesh', 'Andhra Pradesh Local', 'Tirupati', 'Vijayawada', 'Visakha', 'Pune Local', 'Madhya Pradesh', 'Kashmir Kanyakumari', 'Hadapsar', 'Rajya Rani', 'LTT', 'Odisha'].map(
                  (stName) => {
                    const active = trainQuery.toLowerCase() === stName.toLowerCase();
                    return (
                      <button
                        key={stName}
                        type="button"
                        onClick={() => {
                          setTrainQuery(stName);
                          setTrainLimit(25);
                        }}
                        className={`rounded-lg border px-2 py-0.5 text-[11px] font-semibold transition ${
                          active
                            ? 'border-sky-400 bg-sky-500/20 text-sky-300'
                            : 'border-slate-800 bg-[#0B1120]/70 text-slate-300 hover:border-sky-500/50'
                        }`}
                      >
                        {stName}
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            {!trainsLoading && !trainsError && trainCounts.catalogSize > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 tabular-nums">
                <span>
                  Showing {trains.length} of {trainCounts.totalCount} matching trains (
                  {trainCounts.catalogSize} All-India trains)
                </span>
                {trains.length < trainCounts.totalCount && (
                  <button
                    type="button"
                    onClick={() => setTrainLimit(500)}
                    className="font-semibold text-amber-300 hover:underline"
                  >
                    Show all ({trainCounts.totalCount})
                  </button>
                )}
              </div>
            )}

            {trainsLoading && <LoadingCard lines={3} />}
            {!trainsLoading && trainsError && (
              <ErrorState
                code={trainsError.code}
                message={trainsError.message}
                onRetry={() => loadTrains(trainQuery, trainLimit)}
              />
            )}
            {!trainsLoading && !trainsError && trains.length === 0 && (
              <EmptyState
                icon={TrainFront}
                title="No matching trains"
                description={`No demo trains matched "${trainQuery}". Try 12952, Tamil Nadu, Rajdhani, or NDLS.`}
              />
            )}
            {!trainsLoading && !trainsError && trains.length > 0 && (
              <div className="space-y-3">
                <TrainVoiceOverBar
                  voice={voice}
                  trains={trains}
                  locationLabel={trainQuery || 'All-India Trains'}
                />
                <ul className="max-h-[480px] space-y-2.5 overflow-y-auto pr-1">
                  {trains.map((train) => {
                    const isThisSpeaking =
                      voice.speakingTrainNumber === train.trainNumber;
                    return (
                      <li
                        key={train.trainNumber}
                        className={`rounded-xl border p-3.5 transition ${
                          isThisSpeaking
                            ? 'border-cyan-400 bg-indigo-950/90 ring-2 ring-pink-400/70'
                            : 'border-indigo-400/25 bg-[#0e1033]/80 hover:border-amber-400/50'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-gradient-to-r from-amber-500/25 to-pink-500/25 px-2 py-0.5 text-sm font-bold text-amber-200 tabular-nums">
                              {train.trainNumber}
                            </span>
                            <span className="font-semibold text-white">
                              {train.trainName}
                            </span>
                            <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-cyan-200">
                              {train.type}
                            </span>
                          </div>
                          <span className="text-xs font-medium text-pink-200/90 tabular-nums">
                            {train.duration}
                            {train.distanceKm ? ` · ${train.distanceKm} km` : ''}
                          </span>
                        </div>
                        <div className="mt-2 space-y-1 text-xs text-slate-300 tabular-nums">
                          <p className="text-cyan-100">
                            {train.from.name} ({train.from.code}) {train.departureTime} →{' '}
                            {train.to.name} ({train.to.code}) {train.arrivalTime}
                            {train.from.state && train.to.state
                              ? ` · ${train.from.state} → ${train.to.state}`
                              : ''}
                          </p>
                          <p className="text-[11px] text-slate-300/85">
                            Classes: {(train.classes || []).join(', ')} · Runs:{' '}
                            {(train.runsOn || ['Daily']).join(', ')}
                            {train.viaStations?.length > 0
                              ? ` · Via: ${train.viaStations.map((v) => v.code).join(', ')}`
                              : ''}
                          </p>
                        </div>
                        <div className="mt-2.5 flex flex-wrap items-center justify-end gap-2">
                          <Link
                            to={`/book-train?trainNumber=${encodeURIComponent(train.trainNumber)}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/50 bg-cyan-500/20 px-2.5 py-1 text-xs font-extrabold text-cyan-200 hover:bg-cyan-500/30"
                          >
                            <TicketCheck className="h-3 w-3" />
                            Book Ticket
                          </Link>
                          <button
                            type="button"
                            onClick={() => voice.speakSingleTrain(train)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                              isThisSpeaking
                                ? 'border-rose-400 bg-rose-500/25 text-rose-100'
                                : 'border-fuchsia-400/45 bg-fuchsia-500/15 text-fuchsia-200 hover:bg-fuchsia-500/25'
                            }`}
                          >
                            {isThisSpeaking ? (
                              <>
                                <Square className="h-3 w-3 fill-current" />
                                Stop
                              </>
                            ) : (
                              <>
                                <Volume2 className="h-3 w-3" />
                                AI Voice
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleTrainSelect(train)}
                            className="inline-flex items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-xs font-bold text-sky-200 hover:bg-sky-500/25"
                          >
                            <Navigation className="h-3 w-3" />
                            Track
                          </button>
                          <Link
                            to={`/map/${train.trainNumber}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-400/45 bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
                          >
                            <MapIcon className="h-3 w-3" />
                            Map
                          </Link>
                          <Link
                            to={`/explore?station=${encodeURIComponent(train.to.code)}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
                          >
                            <Compass className="h-3 w-3" />
                            Local Info
                          </Link>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>

      <section className="space-y-3 lg:sticky lg:top-6">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-100">
            <Clock className="h-4 w-4 text-amber-400" />
            Recent Searches
          </h2>
          {recentSearches.length > 0 && (
            <button
              type="button"
              onClick={handleClearHistory}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </button>
          )}
        </div>

        {recentLoading ? (
          <LoadingCard lines={2} />
        ) : recentSearches.length === 0 ? (
          <EmptyState
            icon={Clock}
            title="No recent searches yet"
            description="Your checked PNRs and train lookups will appear here for one-tap access."
          />
        ) : (
          <div className="space-y-2.5">
            {recentSearches.map((item) => (
              <button
                key={`${item.searchType}-${item.query}`}
                type="button"
                onClick={() => {
                  if (item.searchType === 'pnr') {
                    navigate(`/pnr/${item.query}`);
                  } else {
                    navigate(`/tracking/${item.query}`);
                  }
                }}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#131C31] px-4 py-3 text-left transition hover:border-amber-500/40"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                      {item.searchType}
                    </span>
                    <span className="font-bold text-slate-100 tabular-nums">
                      {item.query}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-sm text-slate-300">{item.summary}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {item.badge && <StatusPill status={item.badge} />}
                  <ArrowRight className="h-4 w-4 text-slate-500" />
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3 lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-gradient-sunset">
            Built for Indian Train Travellers
          </h2>
          <DemoBadge label="Demo showcase" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            to="/pnr/4218593041"
            className="group overflow-hidden rounded-2xl border border-slate-800 bg-[#131C31] transition hover:border-amber-500/50"
          >
            {!liteMode && (
              <div className="aspect-[16/9] overflow-hidden bg-slate-900">
                <img
                  src="/images/real-train-passengers.jpg"
                  alt="Real Indian train passengers seated inside a Jan Shatabdi Express coach"
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                />
              </div>
            )}
            <div className="p-4">
              <p className="text-sm font-bold text-slate-50 group-hover:text-amber-300">
                Instant PNR &amp; Berth Clarity
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Check CNF, RAC &amp; WL status and exact coach berths before boarding.
              </p>
            </div>
          </Link>

          <Link
            to="/tracking/12952"
            className="group overflow-hidden rounded-2xl border border-slate-800 bg-[#131C31] transition hover:border-amber-500/50"
          >
            {!liteMode && (
              <div className="aspect-[16/9] overflow-hidden bg-slate-900">
                <img
                  src="/images/real-patna-station.jpg"
                  alt="Indian express train arriving at Patna Junction railway platform with passengers"
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                />
              </div>
            )}
            <div className="p-4">
              <p className="text-sm font-bold text-slate-50 group-hover:text-amber-300">
                Live Tracking &amp; Route Map
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Follow 374 All-India express, local, Rajdhani, Shatabdi &amp; Vande Bharat trains.
              </p>
            </div>
          </Link>

          <Link
            to="/book-train"
            className="group overflow-hidden rounded-2xl border border-slate-800 bg-[#131C31] transition hover:border-amber-500/50"
          >
            {!liteMode && (
              <div className="aspect-[16/9] overflow-hidden bg-slate-900">
                <img
                  src="/images/real-shatabdi-interior.jpg"
                  alt="Real passengers inside Shatabdi Express train coach with luggage racks"
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                />
              </div>
            )}
            <div className="p-4">
              <p className="text-sm font-bold text-slate-50 group-hover:text-amber-300">
                Train Ticket Booking (Demo)
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Search classes (1A, 2A, 3A, SL, CC) &amp; issue instant 10-digit demo PNR passes.
              </p>
            </div>
          </Link>

          <Link
            to="/metro"
            className="group overflow-hidden rounded-2xl border border-slate-800 bg-[#131C31] transition hover:border-amber-500/50"
          >
            {!liteMode && (
              <div className="aspect-[16/9] overflow-hidden bg-slate-900">
                <img
                  src="/images/real-indian-metro.jpg"
                  alt="Modern Indian Metro train arriving at station platform with screen doors"
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                />
              </div>
            )}
            <div className="p-4">
              <p className="text-sm font-bold text-slate-50 group-hover:text-amber-300">
                Local Commute, Metro &amp; Bus
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Nearest metro GPS, QR pass &amp; AC/Non-AC bus booking across Indian cities.
              </p>
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
}
