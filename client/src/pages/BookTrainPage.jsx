import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowLeftRight,
  BedDouble,
  Calendar,
  CheckCircle2,
  Navigation,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Tag,
  TicketCheck,
  TrainFront,
  Trash2,
  UtensilsCrossed,
  XCircle,
} from 'lucide-react';
import { apiRequest } from '../api/apiClient';
import { useAuth } from '../context/AuthContext';
import { DemoBadge } from '../components/ui/DemoBadge';
import { EmptyState, ErrorState, LoadingCard } from '../components/ui/StateViews';

const QUICK_ROUTES = [
  { label: 'Delhi → Mumbai (NDLS-MMCT)', from: 'NDLS', to: 'MMCT' },
  { label: 'Delhi → Varanasi (NDLS-BSB)', from: 'NDLS', to: 'BSB' },
  { label: 'Visakhapatnam → Hyderabad (VSKP-SC)', from: 'VSKP', to: 'SC' },
  { label: 'Patna → Delhi (PNBE-NDLS)', from: 'PNBE', to: 'NDLS' },
  { label: 'Bhubaneswar → Howrah (BBS-HWH)', from: 'BBS', to: 'HWH' },
  { label: 'All 374+ Trains', from: '', to: '' },
];

const BERTH_PREFERENCES = [
  'No Preference',
  'Lower',
  'Middle',
  'Upper',
  'Side Lower',
  'Side Upper',
  'Window',
];

const QUICK_PROMOS = [
  { code: 'DIWALI30', label: 'DIWALI30 (30% Off)' },
  { code: 'SANKRANTI20', label: 'SANKRANTI20 (20% Off)' },
  { code: 'RATHYATRA25', label: 'RATHYATRA25 (25% Off)' },
];

function defaultTomorrow() {
  return new Date(Date.now() + 86400000).toISOString().slice(0, 10);
}

export function BookTrainPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTrainParam = searchParams.get('trainNumber') || '';
  const initialFromParam = searchParams.get('from') || '';
  const initialToParam = searchParams.get('to') || '';

  const [stations, setStations] = useState([]);
  const [quotas, setQuotas] = useState([
    { code: 'GN', label: 'General (GN)' },
    { code: 'TQ', label: 'Tatkal (TQ)' },
    { code: 'PT', label: 'Premium Tatkal (PT)' },
    { code: 'LD', label: 'Ladies Quota (LD)' },
    { code: 'SS', label: 'Senior Citizen (SS)' },
  ]);

  const [fromStation, setFromStation] = useState(
    initialTrainParam ? '' : initialFromParam || 'NDLS'
  );
  const [toStation, setToStation] = useState(
    initialTrainParam ? '' : initialToParam || 'MMCT'
  );
  const [journeyDate, setJourneyDate] = useState(defaultTomorrow);
  const [quota, setQuota] = useState('GN');
  const [travelClassFilter, setTravelClassFilter] = useState('ALL');
  const [keyword, setKeyword] = useState(initialTrainParam);

  const [trains, setTrains] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedTrain, setSelectedTrain] = useState(null);
  const [selectedClassObj, setSelectedClassObj] = useState(null);
  const [passengers, setPassengers] = useState([
    {
      name: user?.name || '',
      age: '28',
      gender: 'Male',
      berthPreference: 'Lower',
    },
  ]);
  const [includeInsurance, setIncludeInsurance] = useState(true);
  const [promoCode, setPromoCode] = useState('');
  const [contactPhone, setContactPhone] = useState(user?.phone || '');
  const [contactEmail, setContactEmail] = useState(user?.email || '');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmedTicket, setConfirmedTicket] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [cancellingPnr, setCancellingPnr] = useState('');

  useEffect(() => {
    if (user?.name && !passengers[0]?.name) {
      setPassengers((prev) =>
        prev.map((p, i) => (i === 0 ? { ...p, name: user.name } : p))
      );
    }
    if (user?.phone && !contactPhone) setContactPhone(user.phone);
    if (user?.email && !contactEmail) setContactEmail(user.email);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const loadStations = useCallback(async () => {
    try {
      const data = await apiRequest('/api/trains/book/stations');
      if (data.stations) setStations(data.stations);
      if (data.quotas) setQuotas(data.quotas);
    } catch {
      // Non-blocking fallback
    }
  }, []);

  const loadBookings = useCallback(async () => {
    try {
      const data = await apiRequest('/api/trains/bookings');
      setBookings(data.bookings || []);
    } catch {
      // Non-blocking
    }
  }, []);

  const searchTrainsList = useCallback(
    async (overrides = {}) => {
      setLoading(true);
      setError(null);
      try {
        const f = overrides.from !== undefined ? overrides.from : fromStation;
        const t = overrides.to !== undefined ? overrides.to : toStation;
        const q = overrides.q !== undefined ? overrides.q : keyword;
        const qt = overrides.quota !== undefined ? overrides.quota : quota;
        const cls =
          overrides.travelClass !== undefined ? overrides.travelClass : travelClassFilter;
        const dt = overrides.date !== undefined ? overrides.date : journeyDate;

        const qs = new URLSearchParams({
          date: dt,
          quota: qt,
          travelClass: cls,
          limit: '40',
        });
        if (f.trim()) qs.set('from', f.trim());
        if (t.trim()) qs.set('to', t.trim());
        if (q.trim()) qs.set('q', q.trim());

        const data = await apiRequest(`/api/trains/book/search?${qs.toString()}`);
        setTrains(data.trains || []);
        setTotalCount(data.totalCount ?? (data.trains?.length || 0));

        // Auto-select first matching train if launched directly with ?trainNumber=...
        if (initialTrainParam && data.trains?.length === 1 && !selectedTrain) {
          const picked = data.trains[0];
          const firstClass = picked.classAvailability?.[0] || null;
          if (firstClass) {
            setSelectedTrain(picked);
            setSelectedClassObj(firstClass);
          }
        }
      } catch (err) {
        setTrains([]);
        setError(err);
      } finally {
        setLoading(false);
      }
    },
    [
      fromStation,
      toStation,
      keyword,
      quota,
      travelClassFilter,
      journeyDate,
      initialTrainParam,
      selectedTrain,
    ]
  );

  useEffect(() => {
    loadStations();
    loadBookings();
  }, [loadStations, loadBookings]);

  useEffect(() => {
    searchTrainsList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quota, travelClassFilter, journeyDate]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    const next = {};
    if (fromStation.trim()) next.from = fromStation.trim();
    if (toStation.trim()) next.to = toStation.trim();
    if (keyword.trim()) next.trainNumber = keyword.trim();
    setSearchParams(next);
    searchTrainsList();
  }

  function handleSwapStations() {
    const nextFrom = toStation;
    const nextTo = fromStation;
    setFromStation(nextFrom);
    setToStation(nextTo);
    searchTrainsList({ from: nextFrom, to: nextTo });
  }

  function handleQuickRoute(route) {
    setFromStation(route.from);
    setToStation(route.to);
    setKeyword('');
    setSelectedTrain(null);
    setSelectedClassObj(null);
    searchTrainsList({ from: route.from, to: route.to, q: '' });
  }

  function handleSelectTrainClass(train, clsObj) {
    setConfirmedTicket(null);
    setSubmitError('');
    setSelectedTrain(train);
    setSelectedClassObj(clsObj);
    setTimeout(() => {
      document
        .getElementById('train-booking-checkout')
        ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  }

  function handleAddPassenger() {
    if (passengers.length >= 6) return;
    setPassengers((prev) => [
      ...prev,
      { name: '', age: '26', gender: 'Female', berthPreference: 'No Preference' },
    ]);
  }

  function handleRemovePassenger(index) {
    if (passengers.length <= 1) return;
    setPassengers((prev) => prev.filter((_, i) => i !== index));
  }

  function handleUpdatePassenger(index, field, value) {
    setPassengers((prev) =>
      prev.map((p, i) => (i === index ? { ...p, [field]: value } : p))
    );
  }

  async function handleConfirmTicket(e) {
    e.preventDefault();
    if (!selectedTrain || !selectedClassObj) return;

    setSubmitting(true);
    setSubmitError('');
    try {
      const res = await apiRequest('/api/trains/bookings', {
        method: 'POST',
        body: JSON.stringify({
          trainNumber: selectedTrain.trainNumber,
          fromCode: selectedTrain.from.code,
          toCode: selectedTrain.to.code,
          journeyDate,
          travelClass: selectedClassObj.code,
          quota,
          passengers: passengers.map((p) => ({
            ...p,
            age: Number(p.age),
          })),
          includeInsurance,
          promoCode,
          contactPhone,
          contactEmail,
        }),
      });
      setConfirmedTicket(res.booking);
      setSelectedTrain(null);
      setSelectedClassObj(null);
      loadBookings();
    } catch (err) {
      setSubmitError(err.message || 'Unable to book demo train ticket.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancelTicket(pnr) {
    setCancellingPnr(pnr);
    try {
      const res = await apiRequest(`/api/trains/bookings/${encodeURIComponent(pnr)}/cancel`, {
        method: 'POST',
      });
      if (confirmedTicket?.pnr === pnr) {
        setConfirmedTicket(res.booking);
      }
      loadBookings();
    } catch {
      // Non-blocking
    } finally {
      setCancellingPnr('');
    }
  }

  const paxCount = passengers.length;
  const fareSubtotal = selectedClassObj ? selectedClassObj.fareInr * paxCount : 0;
  const estInsurance = includeInsurance ? paxCount : 0;
  const estFee = user?.isPro ? 0 : selectedClassObj?.isAc ? 30 : 15;
  const estTotalBeforePromo = fareSubtotal + estInsurance + estFee;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-slate-300 hover:text-amber-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
        <DemoBadge label="Demo Ticket Simulator · Not IRCTC" />
      </div>

      {/* Hero Search Section */}
      <section className="glass-colorful rounded-2xl border border-indigo-400/35 p-4 sm:p-5 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-extrabold text-gradient-aurora sm:text-2xl">
              <TicketCheck className="h-6 w-6 text-amber-300" />
              Book Indian Train Tickets
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-cyan-100/85">
              Search 374+ trains, check live class availability (1A, 2A, 3A, 3E, SL,
              CC, EC, 2S), pick berths &amp; quotas, and issue an instant demo 10-digit
              PNR pass.
            </p>
          </div>
          <span className="rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-[11px] font-bold text-amber-200">
            {user?.isPro ? 'PRO Active: ₹0 Booking Fee' : 'Standard Convenience Fee'}
          </span>
        </div>

        <form onSubmit={handleSearchSubmit} className="mt-4 space-y-3">
          <div className="grid gap-2.5 sm:grid-cols-[1fr_auto_1fr_170px]">
            <div>
              <label htmlFor="book-from" className="mb-1 block text-xs font-semibold text-slate-300">
                From Station
              </label>
              <input
                id="book-from"
                list="railsaathi-station-list"
                value={fromStation}
                onChange={(e) => setFromStation(e.target.value)}
                placeholder="City / Code (e.g. NDLS)"
                className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0B1120] px-3 text-sm font-semibold text-slate-100 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div className="flex items-end justify-center">
              <button
                type="button"
                onClick={handleSwapStations}
                title="Swap From & To stations"
                className="flex h-[44px] w-[44px] items-center justify-center rounded-xl border border-slate-700 bg-[#0B1120] text-amber-300 hover:border-amber-400"
              >
                <ArrowLeftRight className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label htmlFor="book-to" className="mb-1 block text-xs font-semibold text-slate-300">
                To Station
              </label>
              <input
                id="book-to"
                list="railsaathi-station-list"
                value={toStation}
                onChange={(e) => setToStation(e.target.value)}
                placeholder="City / Code (e.g. MMCT)"
                className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0B1120] px-3 text-sm font-semibold text-slate-100 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="book-date" className="mb-1 block text-xs font-semibold text-slate-300">
                Journey Date
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="book-date"
                  type="date"
                  value={journeyDate}
                  onChange={(e) => setJourneyDate(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0B1120] pl-9 pr-2.5 text-sm font-semibold text-slate-100 focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <datalist id="railsaathi-station-list">
            {stations.map((st) => (
              <option key={st.code} value={st.code}>
                {st.name} ({st.code}){st.state ? ` — ${st.state}` : ''}
              </option>
            ))}
          </datalist>

          <div className="grid gap-2.5 sm:grid-cols-[1fr_165px_150px_auto]">
            <input
              type="search"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Optional: train no. or name (e.g. 12952, Rajdhani, Vande Bharat)"
              className="min-h-[42px] rounded-xl border border-slate-700 bg-[#0B1120] px-3 text-xs font-medium text-slate-100 focus:border-amber-400 focus:outline-none sm:text-sm"
            />
            <select
              aria-label="Booking quota"
              value={quota}
              onChange={(e) => setQuota(e.target.value)}
              className="min-h-[42px] rounded-xl border border-slate-700 bg-[#0B1120] px-3 text-xs font-bold text-slate-100 focus:border-amber-400 focus:outline-none"
            >
              {quotas.map((qItem) => (
                <option key={qItem.code} value={qItem.code}>
                  {qItem.label}
                </option>
              ))}
            </select>
            <select
              aria-label="Class filter"
              value={travelClassFilter}
              onChange={(e) => setTravelClassFilter(e.target.value)}
              className="min-h-[42px] rounded-xl border border-slate-700 bg-[#0B1120] px-3 text-xs font-bold text-slate-100 focus:border-amber-400 focus:outline-none"
            >
              <option value="ALL">All Classes</option>
              {['1A', '2A', '3A', '3E', 'EC', 'CC', 'SL', '2S'].map((cls) => (
                <option key={cls} value={cls}>
                  Class: {cls}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-5 text-sm font-extrabold text-slate-950 hover:bg-amber-400"
            >
              <Search className="h-4 w-4" />
              Find Trains
            </button>
          </div>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-slate-400">Popular Routes:</span>
          {QUICK_ROUTES.map((r) => (
            <button
              key={r.label}
              type="button"
              onClick={() => handleQuickRoute(r)}
              className="rounded-lg border border-slate-700 bg-[#0B1120]/85 px-2.5 py-1 text-[11px] font-bold text-cyan-200 hover:border-cyan-400"
            >
              {r.label}
            </button>
          ))}
        </div>
      </section>

      {/* Confirmed E-Ticket Card */}
      {confirmedTicket && (
        <section className="rounded-2xl border border-emerald-400/50 bg-emerald-950/30 p-5 shadow-lg">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-emerald-500/25 pb-3.5">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-400" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Demo E-Ticket Issued ({confirmedTicket.bookingCode}) · Not Official IRCTC
                </p>
                <h2 className="text-lg font-extrabold text-slate-50 tabular-nums">
                  PNR: {confirmedTicket.pnr} · {confirmedTicket.trainNumber}{' '}
                  {confirmedTicket.trainName}
                </h2>
                <p className="mt-0.5 text-sm text-slate-200 tabular-nums">
                  {confirmedTicket.fromName} ({confirmedTicket.fromCode}) {confirmedTicket.departureTime} →{' '}
                  {confirmedTicket.toName} ({confirmedTicket.toCode}) {confirmedTicket.arrivalTime} ·{' '}
                  {confirmedTicket.journeyDate} · {confirmedTicket.classLabel} ·{' '}
                  {confirmedTicket.quotaLabel}
                </p>
              </div>
            </div>
            <div className="text-right tabular-nums">
              <span
                className={`inline-block rounded-full px-3 py-1 text-xs font-extrabold ${
                  confirmedTicket.status === 'CANCELLED'
                    ? 'bg-rose-500/25 text-rose-200'
                    : 'bg-emerald-500/25 text-emerald-200'
                }`}
              >
                {confirmedTicket.status}
              </span>
              <p className="mt-1.5 text-lg font-extrabold text-amber-300">
                ₹{confirmedTicket.estimatedTotal.toLocaleString('en-IN')}
              </p>
              {confirmedTicket.discountAmount > 0 && (
                <p className="text-[11px] font-semibold text-emerald-300">
                  Saved ₹{confirmedTicket.discountAmount} ({confirmedTicket.promoCode})
                </p>
              )}
            </div>
          </div>

          <div className="mt-3.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {confirmedTicket.passengers.map((pax, idx) => (
              <div
                key={`${pax.name}-${idx}`}
                className="rounded-xl border border-slate-800 bg-[#0B1120]/80 p-3 text-xs"
              >
                <p className="font-bold text-slate-100">
                  {idx + 1}. {pax.name} ({pax.age} {pax.gender[0]})
                </p>
                <p className="mt-1 font-extrabold text-cyan-300 tabular-nums">
                  {pax.currentStatus}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Link
              to={`/pnr/${confirmedTicket.pnr}`}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 text-xs font-extrabold text-slate-950 hover:bg-amber-400"
            >
              <TicketCheck className="h-3.5 w-3.5" />
              View Live PNR Page
            </Link>
            <Link
              to={`/waiting-hall?pnr=${confirmedTicket.pnr}&station=${confirmedTicket.fromCode}`}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-cyan-400/45 bg-cyan-500/15 px-3.5 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25"
            >
              <BedDouble className="h-3.5 w-3.5" />
              Book Waiting Hall (PNR)
            </Link>
            <Link
              to={`/food?trainNumber=${confirmedTicket.trainNumber}&coach=${confirmedTicket.passengers[0]?.coach || ''}&seat=${confirmedTicket.passengers[0]?.berth || ''}`}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-pink-400/45 bg-pink-500/15 px-3.5 text-xs font-bold text-pink-200 hover:bg-pink-500/25"
            >
              <UtensilsCrossed className="h-3.5 w-3.5" />
              Order Train Meal to Berth
            </Link>
            {confirmedTicket.status !== 'CANCELLED' && (
              <button
                type="button"
                disabled={cancellingPnr === confirmedTicket.pnr}
                onClick={() => handleCancelTicket(confirmedTicket.pnr)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-rose-500/45 bg-rose-500/15 px-3.5 text-xs font-bold text-rose-200 hover:bg-rose-500/25 disabled:opacity-50"
              >
                <XCircle className="h-3.5 w-3.5" />
                {cancellingPnr === confirmedTicket.pnr ? 'Cancelling...' : 'Cancel Ticket'}
              </button>
            )}
          </div>
        </section>
      )}

      {/* Main Split: Train Results + Multi-Passenger Checkout */}
      <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr] lg:items-start">
        <div className="space-y-3.5">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-300">
              {loading
                ? 'Searching trains...'
                : `${trains.length} Trains Shown (${totalCount} Matched) · Tap a Class to Book`}
            </h2>
          </div>

          {loading && <LoadingCard lines={6} />}

          {!loading && error && (
            <ErrorState
              code={error.code}
              status={error.status}
              endpoint={error.endpoint}
              detail={error.detail}
              message={error.message}
              onRetry={() => searchTrainsList()}
            />
          )}

          {!loading && !error && trains.length === 0 && (
            <EmptyState
              icon={TrainFront}
              title="No trains matched that route/filter"
              description="Try swapping stations, switching Class to All, or picking one of the Popular Routes above."
              action={
                <button
                  type="button"
                  onClick={() => handleQuickRoute(QUICK_ROUTES[5])}
                  className="min-h-[42px] rounded-xl bg-amber-500/20 px-4 text-sm font-bold text-amber-300 hover:bg-amber-500/30"
                >
                  Show All 374+ Trains
                </button>
              }
            />
          )}

          {!loading &&
            !error &&
            trains.map((train) => (
              <article
                key={train.trainNumber}
                className="rounded-2xl border border-slate-800 bg-[#131C31] p-4 transition hover:border-indigo-400/50"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-amber-500/20 px-2 py-0.5 text-xs font-extrabold text-amber-300 tabular-nums">
                        {train.trainNumber}
                      </span>
                      <span className="rounded-lg border border-slate-700 bg-[#0B1120] px-2 py-0.5 text-[11px] font-bold text-cyan-200">
                        {train.type}
                      </span>
                    </div>
                    <h3 className="mt-1 text-base font-extrabold text-slate-50">
                      {train.trainName}
                    </h3>
                    <p className="mt-1 text-xs text-slate-300 tabular-nums">
                      <strong className="text-slate-100">{train.from.code}</strong>{' '}
                      {train.departureTime} <span className="text-slate-500">━━ {train.duration} ({train.distanceKm} km) ━━▶</span>{' '}
                      <strong className="text-slate-100">{train.to.code}</strong>{' '}
                      {train.arrivalTime}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {train.from.name} → {train.to.name} · Runs: {(train.runsOn || ['Daily']).join(', ')}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Link
                      to={`/tracking/${train.trainNumber}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-bold text-sky-200 hover:bg-sky-500/25"
                    >
                      <Navigation className="h-3 w-3" />
                      Track
                    </Link>
                    <Link
                      to={`/seats?class=${train.classAvailability?.[0]?.code || '3A'}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0B1120] px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:border-amber-400"
                    >
                      Seats
                    </Link>
                  </div>
                </div>

                {/* Class Fare & Availability Picker */}
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {train.classAvailability.map((cls) => {
                    const isPicked =
                      selectedTrain?.trainNumber === train.trainNumber &&
                      selectedClassObj?.code === cls.code;
                    const statusStyle =
                      cls.statusCode === 'AVL'
                        ? 'text-emerald-300'
                        : cls.statusCode === 'RAC'
                        ? 'text-amber-300'
                        : 'text-rose-300';
                    return (
                      <button
                        key={cls.code}
                        type="button"
                        onClick={() => handleSelectTrainClass(train, cls)}
                        className={`rounded-xl border p-2.5 text-left transition tabular-nums ${
                          isPicked
                            ? 'border-amber-400 bg-amber-500/20 shadow-md'
                            : 'border-slate-700/80 bg-[#0B1120] hover:border-cyan-400/70'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold text-slate-100">
                            {cls.code}
                          </span>
                          <span className="text-xs font-extrabold text-amber-300">
                            ₹{cls.fareInr.toLocaleString('en-IN')}
                          </span>
                        </div>
                        <p className={`mt-1 text-[11px] font-bold ${statusStyle}`}>
                          {cls.statusText}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </article>
            ))}
        </div>

        {/* Booking Checkout Panel + History */}
        <div className="space-y-4 lg:sticky lg:top-6">
          {selectedTrain && selectedClassObj ? (
            <section
              id="train-booking-checkout"
              className="rounded-2xl border border-amber-500/50 bg-[#131C31] p-4 sm:p-5 shadow-xl"
            >
              <div className="border-b border-slate-800 pb-3">
                <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Passenger &amp; Berth Checkout
                </p>
                <h3 className="mt-0.5 text-base font-extrabold text-slate-50">
                  {selectedTrain.trainNumber} · {selectedTrain.trainName}
                </h3>
                <p className="mt-0.5 text-xs text-slate-300 tabular-nums">
                  {selectedTrain.from.code} → {selectedTrain.to.code} · {journeyDate} ·{' '}
                  <strong className="text-cyan-300">{selectedClassObj.label}</strong> ({quota}) ·{' '}
                  <span className="text-emerald-300">{selectedClassObj.statusText}</span>
                </p>
              </div>

              <form onSubmit={handleConfirmTicket} className="mt-4 space-y-4">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      Passengers ({passengers.length}/6)
                    </span>
                    {passengers.length < 6 && (
                      <button
                        type="button"
                        onClick={handleAddPassenger}
                        className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/45 bg-cyan-500/15 px-2.5 py-1 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Passenger
                      </button>
                    )}
                  </div>

                  {passengers.map((pax, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-800 bg-[#0B1120]/80 p-3 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-amber-300">
                          Passenger {idx + 1}
                        </span>
                        {passengers.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemovePassenger(idx)}
                            className="text-xs text-rose-400 hover:text-rose-300"
                            aria-label={`Remove passenger ${idx + 1}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      <input
                        type="text"
                        required
                        value={pax.name}
                        onChange={(e) => handleUpdatePassenger(idx, 'name', e.target.value)}
                        placeholder="Full Name (as per ID)"
                        className="min-h-[40px] w-full rounded-lg border border-slate-700 bg-[#131C31] px-3 text-xs font-semibold text-slate-100 focus:border-amber-400 focus:outline-none"
                      />

                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="number"
                          required
                          min={1}
                          max={115}
                          value={pax.age}
                          onChange={(e) => handleUpdatePassenger(idx, 'age', e.target.value)}
                          placeholder="Age"
                          className="min-h-[38px] rounded-lg border border-slate-700 bg-[#131C31] px-2.5 text-xs font-semibold text-slate-100 focus:border-amber-400 focus:outline-none tabular-nums"
                        />
                        <select
                          aria-label={`Passenger ${idx + 1} gender`}
                          value={pax.gender}
                          onChange={(e) => handleUpdatePassenger(idx, 'gender', e.target.value)}
                          className="min-h-[38px] rounded-lg border border-slate-700 bg-[#131C31] px-2 text-xs font-semibold text-slate-100 focus:border-amber-400 focus:outline-none"
                        >
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Other">Other</option>
                        </select>
                        <select
                          aria-label={`Passenger ${idx + 1} berth preference`}
                          value={pax.berthPreference}
                          onChange={(e) =>
                            handleUpdatePassenger(idx, 'berthPreference', e.target.value)
                          }
                          className="min-h-[38px] rounded-lg border border-slate-700 bg-[#131C31] px-2 text-xs font-semibold text-slate-100 focus:border-amber-400 focus:outline-none"
                        >
                          {BERTH_PREFERENCES.map((bp) => (
                            <option key={bp} value={bp}>
                              {bp}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Promo Code & Contact */}
                <div className="space-y-2.5">
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="train-phone" className="mb-1 block text-xs text-slate-400">
                        Contact Mobile *
                      </label>
                      <input
                        id="train-phone"
                        type="tel"
                        required
                        maxLength={10}
                        value={contactPhone}
                        onChange={(e) =>
                          setContactPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
                        }
                        placeholder="10-digit mobile"
                        className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-[#0B1120] px-3 text-sm text-slate-100 focus:border-amber-400 focus:outline-none tabular-nums"
                      />
                    </div>
                    <div>
                      <label htmlFor="train-email" className="mb-1 block text-xs text-slate-400">
                        Email for E-Ticket
                      </label>
                      <input
                        id="train-email"
                        type="email"
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="traveller@email.com"
                        className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-[#0B1120] px-3 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="train-promo" className="mb-1 flex items-center gap-1 text-xs text-slate-400">
                      <Tag className="h-3 w-3 text-pink-400" />
                      Festival Promo Code (Optional)
                    </label>
                    <input
                      id="train-promo"
                      type="text"
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                      placeholder="e.g. DIWALI30 or SANKRANTI20"
                      className="min-h-[40px] w-full rounded-xl border border-slate-700 bg-[#0B1120] px-3 text-xs font-bold uppercase text-slate-100 focus:border-pink-400 focus:outline-none"
                    />
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {QUICK_PROMOS.map((pr) => (
                        <button
                          key={pr.code}
                          type="button"
                          onClick={() => setPromoCode(pr.code)}
                          className="rounded-lg border border-pink-400/35 bg-pink-500/10 px-2 py-0.5 text-[10px] font-bold text-pink-200 hover:bg-pink-500/20"
                        >
                          {pr.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="flex items-center gap-2 rounded-xl border border-slate-800 bg-[#0B1120]/70 p-2.5 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeInsurance}
                      onChange={(e) => setIncludeInsurance(e.target.checked)}
                      className="h-4 w-4 accent-amber-400"
                    />
                    <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                    <span>Include Travel Insurance (₹1 / passenger)</span>
                  </label>
                </div>

                {/* Fare Breakdown */}
                <div className="rounded-xl border border-slate-800 bg-[#0B1120]/85 p-3.5 text-xs space-y-1.5 tabular-nums">
                  <div className="flex justify-between text-slate-300">
                    <span>
                      Ticket Fare ({selectedClassObj.code} × {paxCount} pax)
                    </span>
                    <span>₹{fareSubtotal.toLocaleString('en-IN')}</span>
                  </div>
                  {includeInsurance && (
                    <div className="flex justify-between text-slate-400">
                      <span>Travel Insurance</span>
                      <span>₹{estInsurance}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-400">
                    <span>RailSaathi Convenience Fee</span>
                    <span>{estFee === 0 ? 'FREE (PRO)' : `₹${estFee}`}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-800 pt-2 text-sm font-extrabold text-amber-300">
                    <span>Estimated Total</span>
                    <span>₹{estTotalBeforePromo.toLocaleString('en-IN')}</span>
                  </div>
                  {promoCode && (
                    <p className="text-[11px] font-semibold text-emerald-300">
                      Festival discount ({promoCode}) applies cleanly at checkout.
                    </p>
                  )}
                </div>

                {submitError && (
                  <p className="text-xs font-semibold text-rose-400" role="alert">
                    {submitError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-pink-500 to-cyan-400 px-5 text-sm font-extrabold text-slate-950 shadow-lg hover:brightness-110 disabled:opacity-50"
                >
                  <Sparkles className="h-4 w-4" />
                  {submitting
                    ? 'Issuing E-Ticket...'
                    : 'Confirm & Issue Demo Train Ticket'}
                </button>
              </form>
            </section>
          ) : (
            <div className="hidden lg:block rounded-2xl border border-dashed border-slate-800 bg-[#131C31]/55 p-6 text-center">
              <TrainFront className="mx-auto h-7 w-7 text-amber-400" />
              <p className="mt-2 text-sm font-bold text-slate-100">
                Select any train class card to book
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Choose 1A, 2A, 3A, 3E, SL, CC, EC, or 2S on any train card to enter
                passenger details, berth preferences &amp; generate a 10-digit demo PNR.
              </p>
            </div>
          )}

          {/* Booked Train Tickets History */}
          {bookings.length > 0 && (
            <section className="rounded-2xl border border-slate-800 bg-[#131C31] p-4 sm:p-5">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-100">
                <TicketCheck className="h-4 w-4 text-amber-400" />
                My Booked Train Tickets ({bookings.length})
              </h3>
              <div className="mt-3 space-y-2.5">
                {bookings.map((b) => (
                  <div
                    key={b.pnr}
                    className="rounded-xl border border-slate-800 bg-[#0B1120]/75 p-3 text-xs space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-extrabold text-slate-100 tabular-nums">
                          PNR {b.pnr} · {b.trainNumber} ({b.travelClass})
                        </p>
                        <p className="text-slate-400 tabular-nums">
                          {b.fromCode} → {b.toCode} · {b.journeyDate} · {b.passengerCount} pax
                        </p>
                      </div>
                      <div className="text-right tabular-nums">
                        <p className="font-bold text-amber-300">
                          ₹{b.estimatedTotal.toLocaleString('en-IN')}
                        </p>
                        <p
                          className={`text-[11px] font-bold ${
                            b.status === 'CANCELLED' ? 'text-rose-400' : 'text-emerald-300'
                          }`}
                        >
                          {b.status}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Link
                        to={`/pnr/${b.pnr}`}
                        className="text-[11px] font-bold text-cyan-300 hover:underline"
                      >
                        PNR Status
                      </Link>
                      <Link
                        to={`/waiting-hall?pnr=${b.pnr}&station=${b.fromCode}`}
                        className="text-[11px] font-bold text-amber-300 hover:underline"
                      >
                        Waiting Hall
                      </Link>
                      {b.status !== 'CANCELLED' && (
                        <button
                          type="button"
                          disabled={cancellingPnr === b.pnr}
                          onClick={() => handleCancelTicket(b.pnr)}
                          className="text-[11px] font-bold text-rose-400 hover:underline disabled:opacity-50"
                        >
                          {cancellingPnr === b.pnr ? 'Cancelling...' : 'Cancel'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
