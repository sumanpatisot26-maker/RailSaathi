import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bus,
  CheckCircle2,
  Crown,
  LocateFixed,
  MapPin,
  QrCode,
  Search,
  Snowflake,
  TicketCheck,
  TrainFront,
  Wind,
} from 'lucide-react';
import { apiRequest } from '../api/apiClient';
import { useAuth } from '../context/AuthContext';
import { DemoBadge } from '../components/ui/DemoBadge';
import { MetroLineMap } from '../components/transit/MetroLineMap';
import { EmptyState, ErrorState, LoadingCard } from '../components/ui/StateViews';

const BUS_QUICK_CITIES = [
  'Visakhapatnam',
  'Vijayawada',
  'Tirupati',
  'Hyderabad',
  'Bhubaneswar',
  'Pune',
  'Bengaluru',
  'Jaipur',
];

export function TransitPage({ initialTab = 'metro' }) {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState(initialTab);

  // Metro state
  const [metroCity, setMetroCity] = useState('DELHI');
  const [metroData, setMetroData] = useState(null);
  const [metroLoading, setMetroLoading] = useState(true);
  const [metroError, setMetroError] = useState(null);
  const [selectedLineId, setSelectedLineId] = useState('');
  const [fromCode, setFromCode] = useState('');
  const [toCode, setToCode] = useState('');
  const [metroPax, setMetroPax] = useState(1);
  const [metroDate, setMetroDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [metroPaxName, setMetroPaxName] = useState(() => user?.name || '');
  const [metroBooking, setMetroBooking] = useState(false);
  const [metroTicketResult, setMetroTicketResult] = useState(null);
  const [metroBookingErr, setMetroBookingErr] = useState('');
  const [locatingMetro, setLocatingMetro] = useState(false);
  const [userCoords, setUserCoords] = useState(null);
  const [metroNotice, setMetroNotice] = useState('');

  // Bus state
  const [busQuery, setBusQuery] = useState('');
  const [acFilter, setAcFilter] = useState('ALL');
  const [seatFilter, setSeatFilter] = useState('ALL');
  const [buses, setBuses] = useState([]);
  const [busLoading, setBusLoading] = useState(true);
  const [busError, setBusError] = useState(null);
  const [selectedBus, setSelectedBus] = useState(null);
  const [busTravelDate, setBusTravelDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [busSeats, setBusSeats] = useState(1);
  const [busSeatPref, setBusSeatPref] = useState('Window');
  const [busBoarding, setBusBoarding] = useState('');
  const [busPaxName, setBusPaxName] = useState(() => user?.name || '');
  const [busPaxPhone, setBusPaxPhone] = useState(() => user?.phone || '');
  const [busPromoCode, setBusPromoCode] = useState(() =>
    (searchParams.get('promo') || '').toUpperCase()
  );
  const [busAppliedOffer, setBusAppliedOffer] = useState(null);
  const [busPromoMsg, setBusPromoMsg] = useState('');
  const [busSubmitting, setBusSubmitting] = useState(false);
  const [busSubmitErr, setBusSubmitErr] = useState('');
  const [busTicketResult, setBusTicketResult] = useState(null);

  // Recent Transit Bookings
  const [recentTickets, setRecentTickets] = useState([]);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (user?.name) {
      if (!metroPaxName) setMetroPaxName(user.name);
      if (!busPaxName) setBusPaxName(user.name);
    }
    if (user?.phone && !busPaxPhone) {
      setBusPaxPhone(user.phone);
    }
  }, [user, metroPaxName, busPaxName, busPaxPhone]);

  const loadBookings = useCallback(async () => {
    try {
      const res = await apiRequest('/api/transit/bookings');
      setRecentTickets(res.bookings || []);
    } catch {
      // Non-blocking history fetch
    }
  }, []);

  const loadMetro = useCallback(async (cityParam, coords = null) => {
    setMetroLoading(true);
    setMetroError(null);
    try {
      const qs = new URLSearchParams();
      if (coords?.lat && coords?.lng) {
        qs.set('lat', String(coords.lat));
        qs.set('lng', String(coords.lng));
      } else if (cityParam) {
        qs.set('city', cityParam);
      }
      const res = await apiRequest(`/api/transit/metro?${qs.toString()}`);
      setMetroData(res);
      const sys = res.activeSystem;
      if (sys?.lines?.length > 0) {
        const line =
          res.nearestStation?.lineId
            ? sys.lines.find((l) => l.id === res.nearestStation.lineId) || sys.lines[0]
            : sys.lines[0];
        setSelectedLineId(line.id);
        setFromCode(res.nearestStation?.code || line.stations[0]?.code || '');
        setToCode(line.stations[line.stations.length - 1]?.code || '');
      }
      if (sys?.id) setMetroCity(sys.id);
    } catch (err) {
      setMetroError(err);
    } finally {
      setMetroLoading(false);
    }
  }, []);

  const loadBuses = useCallback(async () => {
    setBusLoading(true);
    setBusError(null);
    try {
      const qs = new URLSearchParams();
      if (busQuery.trim()) qs.set('q', busQuery.trim());
      qs.set('acType', acFilter);
      qs.set('seatCategory', seatFilter);
      const res = await apiRequest(`/api/transit/buses?${qs.toString()}`);
      setBuses(res.buses || []);
    } catch (err) {
      setBusError(err);
    } finally {
      setBusLoading(false);
    }
  }, [busQuery, acFilter, seatFilter]);

  useEffect(() => {
    loadMetro(metroCity);
    loadBookings();
  }, [loadMetro, loadBookings]);

  useEffect(() => {
    loadBuses();
  }, [loadBuses]);

  function handleNearestMetroGps() {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setMetroNotice('Geolocation unavailable in this browser. Pick any Metro city below.');
      return;
    }
    setLocatingMetro(true);
    setMetroNotice('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setUserCoords(coords);
        setLocatingMetro(false);
        setMetroNotice('GPS matched to your nearest Metro station!');
        loadMetro('', coords);
      },
      () => {
        setLocatingMetro(false);
        setMetroNotice('Location access denied. Choose your Metro city below.');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  }

  const activeSystem = metroData?.activeSystem;
  const activeLine =
    activeSystem?.lines?.find((l) => l.id === selectedLineId) ||
    activeSystem?.lines?.[0] ||
    null;
  const lineStations = activeLine?.stations || [];

  const fromIdx = lineStations.findIndex((s) => s.code === fromCode);
  const toIdx = lineStations.findIndex((s) => s.code === toCode);
  const metroHops =
    fromIdx >= 0 && toIdx >= 0 && fromIdx !== toIdx ? Math.abs(toIdx - fromIdx) : 0;
  const metroBaseFare =
    metroHops > 0
      ? ((activeSystem?.baseFare || 10) + metroHops * (activeSystem?.perStopFare || 5)) *
        metroPax
      : 0;
  const metroPlatformFee = user?.isPro ? 0 : 5;
  const metroEstimatedTotal = metroBaseFare > 0 ? metroBaseFare + metroPlatformFee : 0;

  async function handleBookMetro(e) {
    e.preventDefault();
    if (!activeSystem || !activeLine) return;
    setMetroBooking(true);
    setMetroBookingErr('');
    try {
      const res = await apiRequest('/api/transit/metro/book', {
        method: 'POST',
        body: JSON.stringify({
          cityId: activeSystem.id,
          lineId: activeLine.id,
          fromCode,
          toCode,
          passengers: metroPax,
          passengerName: metroPaxName || 'Traveller',
          journeyDate: metroDate,
        }),
      });
      setMetroTicketResult(res.booking);
      loadBookings();
    } catch (err) {
      setMetroBookingErr(err.message || 'Could not book Metro ticket.');
    } finally {
      setMetroBooking(false);
    }
  }

  useEffect(() => {
    const promoParam = (searchParams.get('promo') || '').toUpperCase();
    if (promoParam) {
      setBusPromoCode(promoParam);
    }
  }, [searchParams]);

  const validateBusPromo = useCallback(async (codeToCheck, baseTotal) => {
    const clean = String(codeToCheck || '').trim().toUpperCase();
    if (!clean) {
      setBusAppliedOffer(null);
      setBusPromoMsg('');
      return;
    }
    try {
      const res = await apiRequest('/api/festivals/validate', {
        method: 'POST',
        body: JSON.stringify({ promoCode: clean, baseAmount: baseTotal }),
      });
      setBusAppliedOffer(res.offer);
      setBusPromoMsg(
        `${res.offer.festivalName}: -₹${res.offer.discountAmount} (${res.offer.discountPercent}% OFF)`
      );
    } catch (err) {
      setBusAppliedOffer(null);
      setBusPromoMsg(err.message || 'Invalid coupon code.');
    }
  }, []);

  useEffect(() => {
    if (selectedBus && busPromoCode) {
      validateBusPromo(busPromoCode, busSeats * selectedBus.fareInr);
    }
  }, [selectedBus, busSeats, busPromoCode, validateBusPromo]);

  async function handleBookBus(e) {
    e.preventDefault();
    if (!selectedBus) return;
    setBusSubmitting(true);
    setBusSubmitErr('');
    try {
      const res = await apiRequest('/api/transit/buses/book', {
        method: 'POST',
        body: JSON.stringify({
          busId: selectedBus.id,
          travelDate: busTravelDate,
          seats: busSeats,
          seatPreference: busSeatPref,
          boardingPoint: busBoarding || selectedBus.boardingPoints[0],
          passengerName: busPaxName,
          passengerPhone: busPaxPhone,
          promoCode: busPromoCode.trim(),
        }),
      });
      setBusTicketResult(res.booking);
      setSelectedBus(null);
      loadBookings();
    } catch (err) {
      setBusSubmitErr(err.message || 'Could not book bus ticket.');
    } finally {
      setBusSubmitting(false);
    }
  }

  const busFee = user?.isPro ? 0 : 15;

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
        <DemoBadge />
      </div>

      {/* Header + Metro / Bus Switcher */}
      <section className="glass-colorful rounded-2xl border border-indigo-400/30 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-extrabold text-gradient-aurora sm:text-2xl">
              <TrainFront className="h-5 w-5 text-cyan-300" />
              Metro Rail Location &amp; AC / Non-AC Bus Booking
            </h1>
            <p className="mt-1 text-xs text-slate-300 sm:text-sm">
              Track live Metro lines on OpenStreetMap, book QR Metro tickets, or reserve{' '}
              <strong className="text-cyan-200">AC</strong> &amp;{' '}
              <strong className="text-amber-200">Non-AC</strong> buses across India.
            </p>
          </div>
          {user?.isPro ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-300 via-pink-400 to-cyan-300 px-3 py-1 text-xs font-extrabold text-slate-950">
              <Crown className="h-3.5 w-3.5" />
              PRO · ₹0 Fee
            </span>
          ) : (
            <Link
              to="/account?tab=plans"
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/50 bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
            >
              <Crown className="h-3.5 w-3.5" />
              Go Pro for ₹0 Convenience Fee
            </Link>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-xl border border-indigo-400/25 bg-black/30 p-1">
          <button
            type="button"
            onClick={() => setActiveTab('metro')}
            className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg text-xs font-extrabold transition sm:text-sm ${
              activeTab === 'metro'
                ? 'bg-gradient-to-r from-cyan-400 to-indigo-400 text-slate-950 shadow'
                : 'text-slate-200 hover:bg-white/5'
            }`}
          >
            <TrainFront className="h-4 w-4" />
            Metro Location &amp; QR Ticket
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('bus')}
            className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg text-xs font-extrabold transition sm:text-sm ${
              activeTab === 'bus'
                ? 'bg-gradient-to-r from-amber-300 via-pink-400 to-cyan-300 text-slate-950 shadow'
                : 'text-slate-200 hover:bg-white/5'
            }`}
          >
            <Bus className="h-4 w-4" />
            Bus Booking (AC / Non-AC)
          </button>
        </div>
      </section>

      {activeTab === 'metro' ? (
        <div className="space-y-5">
          {/* Metro City & GPS Picker */}
          <section className="glass-colorful rounded-2xl border border-cyan-400/30 p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-cyan-200">
                1. Choose Metro City or Find Nearest Metro
              </h2>
              <button
                type="button"
                disabled={locatingMetro}
                onClick={handleNearestMetroGps}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-300 px-3.5 text-xs font-extrabold text-slate-950 hover:brightness-110"
              >
                <LocateFixed className={`h-3.5 w-3.5 ${locatingMetro ? 'animate-spin' : ''}`} />
                {locatingMetro ? 'Locating...' : 'Find Nearest Metro (GPS)'}
              </button>
            </div>

            {metroNotice && (
              <p className="rounded-xl border border-cyan-400/35 bg-black/30 px-3 py-2 text-xs text-cyan-100">
                {metroNotice}
                {metroData?.nearestStation && metroData?.nearestDistanceKm !== null
                  ? ` Nearest: ${metroData.nearestStation.name} (${metroData.nearestDistanceKm} km away).`
                  : ''}
              </p>
            )}

            <div className="flex gap-2 overflow-x-auto pb-1">
              {(metroData?.cities || []).map((c) => {
                const selected = activeSystem?.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setUserCoords(null);
                      setMetroNotice('');
                      loadMetro(c.id);
                    }}
                    className={`shrink-0 rounded-xl border px-3 py-2 text-left text-xs transition ${
                      selected
                        ? 'border-cyan-300 bg-cyan-400 text-slate-950 font-extrabold'
                        : 'border-indigo-400/30 bg-black/30 text-slate-200 hover:border-cyan-400/60'
                    }`}
                  >
                    <span className="block">{c.city}</span>
                    <span
                      className={`block text-[10px] ${
                        selected ? 'text-slate-900' : 'text-slate-400'
                      }`}
                    >
                      {c.lineCount} Line{c.lineCount > 1 ? 's' : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {metroLoading && <LoadingCard lines={5} />}
          {!metroLoading && metroError && (
            <ErrorState
              code={metroError.code}
              message={metroError.message}
              onRetry={() => loadMetro(metroCity)}
            />
          )}

          {!metroLoading && !metroError && activeSystem && activeLine && (
            <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr] lg:items-start">
              <div className="space-y-4">
                {/* Line Selector & Live Metro Status */}
                <div className="glass-colorful rounded-2xl border border-indigo-400/30 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                      {activeSystem.operator}
                    </span>
                    <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200">
                      Every {activeLine.frequencyMin} min
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {activeSystem.lines.map((line) => (
                      <button
                        key={line.id}
                        type="button"
                        onClick={() => {
                          setSelectedLineId(line.id);
                          setFromCode(line.stations[0]?.code || '');
                          setToCode(line.stations[line.stations.length - 1]?.code || '');
                        }}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                          activeLine.id === line.id
                            ? 'border-amber-300 bg-amber-400/20 text-amber-100'
                            : 'border-slate-700 bg-black/30 text-slate-300'
                        }`}
                      >
                        {line.name}
                      </button>
                    ))}
                  </div>

                  <p className="rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-100">
                    🚇 Live Metro Status: {activeLine.nextTrainText}
                  </p>
                </div>

                {/* Interactive Leaflet Metro Station Map */}
                <MetroLineMap
                  city={activeSystem.city}
                  line={activeLine}
                  fromCode={fromCode}
                  toCode={toCode}
                  userCoords={userCoords}
                />
              </div>

              {/* Book Metro QR Ticket Form */}
              <div className="space-y-4">
                {metroTicketResult && (
                  <div
                    role="status"
                    className="glass-colorful rounded-2xl border border-emerald-400/50 p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="flex items-center gap-1.5 text-sm font-extrabold text-emerald-200">
                        <CheckCircle2 className="h-4 w-4" />
                        Metro QR Ticket Confirmed
                      </p>
                      <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-xs font-extrabold text-emerald-200 tabular-nums">
                        {metroTicketResult.ticketCode}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-black/35 p-3">
                      <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-white text-slate-950 p-1">
                        <QrCode className="h-10 w-10" />
                        <span className="text-[8px] font-extrabold">GATE QR</span>
                      </div>
                      <div className="text-xs space-y-0.5">
                        <p className="font-bold text-white">{metroTicketResult.city}</p>
                        <p className="text-cyan-200">
                          {metroTicketResult.fromName} → {metroTicketResult.toName}
                        </p>
                        <p className="text-slate-300 tabular-nums">
                          {metroTicketResult.passengers} Pax · {metroTicketResult.travelDate} ·{' '}
                          <strong className="text-amber-300">
                            ₹{metroTicketResult.totalAmount}
                          </strong>
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <form
                  onSubmit={handleBookMetro}
                  className="glass-colorful rounded-2xl border border-pink-400/35 p-4 sm:p-5 space-y-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-extrabold text-gradient-sunset">
                      Book Metro QR Ticket
                    </h3>
                    <DemoBadge label="Demo Ticket" />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-300">
                      From Metro Station
                    </label>
                    <select
                      value={fromCode}
                      onChange={(e) => setFromCode(e.target.value)}
                      className="min-h-[44px] w-full rounded-xl border border-indigo-400/35 bg-[#0B1120] px-3 text-sm font-semibold text-slate-100 focus:border-cyan-400 focus:outline-none"
                    >
                      {lineStations.map((st) => (
                        <option key={st.code} value={st.code}>
                          {st.name} ({st.code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-300">
                      To Metro Station
                    </label>
                    <select
                      value={toCode}
                      onChange={(e) => setToCode(e.target.value)}
                      className="min-h-[44px] w-full rounded-xl border border-indigo-400/35 bg-[#0B1120] px-3 text-sm font-semibold text-slate-100 focus:border-cyan-400 focus:outline-none"
                    >
                      {lineStations.map((st) => (
                        <option key={st.code} value={st.code}>
                          {st.name} ({st.code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-300">
                        Passengers
                      </label>
                      <select
                        value={metroPax}
                        onChange={(e) => setMetroPax(Number(e.target.value))}
                        className="min-h-[44px] w-full rounded-xl border border-indigo-400/35 bg-[#0B1120] px-3 text-sm font-semibold text-slate-100"
                      >
                        {[1, 2, 3, 4, 5, 6].map((n) => (
                          <option key={n} value={n}>
                            {n} Ticket{n > 1 ? 's' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-300">
                        Date
                      </label>
                      <input
                        type="date"
                        value={metroDate}
                        onChange={(e) => setMetroDate(e.target.value)}
                        className="min-h-[44px] w-full rounded-xl border border-indigo-400/35 bg-[#0B1120] px-3 text-xs font-semibold text-slate-100"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-300">
                      Passenger Name
                    </label>
                    <input
                      type="text"
                      value={metroPaxName}
                      onChange={(e) => setMetroPaxName(e.target.value)}
                      placeholder="Your name (optional)"
                      className="min-h-[44px] w-full rounded-xl border border-indigo-400/35 bg-[#0B1120] px-3 text-sm text-slate-100"
                    />
                  </div>

                  <div className="rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-xs tabular-nums space-y-1">
                    <div className="flex justify-between text-slate-300">
                      <span>
                        Metro Fare ({metroHops} stop{metroHops === 1 ? '' : 's'} × {metroPax} pax)
                      </span>
                      <span>₹{metroBaseFare}</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Platform Fee {user?.isPro ? '(Pro Waived)' : ''}</span>
                      <span>₹{metroBaseFare > 0 ? metroPlatformFee : 0}</span>
                    </div>
                    <div className="flex justify-between border-t border-white/10 pt-1 text-sm font-extrabold text-amber-300">
                      <span>Total Payable</span>
                      <span>₹{metroEstimatedTotal}</span>
                    </div>
                  </div>

                  {metroBookingErr && (
                    <p className="text-xs font-semibold text-rose-400" role="alert">
                      {metroBookingErr}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={metroBooking || metroHops === 0}
                    className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-pink-400 to-amber-300 px-4 text-sm font-extrabold text-slate-950 shadow hover:brightness-110 disabled:opacity-50"
                  >
                    <QrCode className="h-4 w-4" />
                    {metroBooking ? 'Generating QR...' : 'Generate Metro QR Ticket'}
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Bus Booking Tab (AC & Non-AC) */
        <div className="space-y-5">
          {busTicketResult && (
            <div
              role="status"
              className="glass-colorful rounded-2xl border border-emerald-400/50 p-4 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-2 font-extrabold text-emerald-200">
                  <CheckCircle2 className="h-5 w-5" />
                  Bus Ticket Confirmed · {busTicketResult.operator}
                </p>
                <span className="rounded bg-emerald-500/20 px-2.5 py-0.5 text-xs font-extrabold text-emerald-200 tabular-nums">
                  {busTicketResult.ticketCode}
                </span>
              </div>
              <p className="text-xs text-slate-200 tabular-nums">
                {busTicketResult.fromName} → {busTicketResult.toName} ·{' '}
                <strong>{busTicketResult.acType === 'AC' ? 'AC' : 'Non-AC'}</strong> (
                {busTicketResult.busType}) · {busTicketResult.passengers} Seat(s) (
                {busTicketResult.seatPreference}) · Date: {busTicketResult.travelDate} · Total:{' '}
                <strong className="text-amber-300">₹{busTicketResult.totalAmount}</strong>
              </p>
            </div>
          )}

          {/* Bus Search & AC / Non-AC Filters */}
          <section className="glass-colorful rounded-2xl border border-indigo-400/30 p-4 sm:p-5 space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={busQuery}
                onChange={(e) => setBusQuery(e.target.value)}
                placeholder="Search city or operator (e.g. Visakhapatnam, Vijayawada, Tirupati, Pune, APSRTC)"
                className="min-h-[46px] w-full rounded-xl border border-indigo-400/35 bg-[#0B1120] pl-10 pr-4 text-sm font-semibold text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'ALL', label: 'All Buses (AC + Non-AC)', icon: Bus },
                { id: 'AC', label: 'AC Buses Only', icon: Snowflake },
                { id: 'NON_AC', label: 'Non-AC Buses Only', icon: Wind },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = acFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAcFilter(opt.id)}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-extrabold transition ${
                      active
                        ? 'border-cyan-300 bg-gradient-to-r from-cyan-400 to-amber-300 text-slate-950'
                        : 'border-indigo-400/30 bg-black/30 text-slate-200 hover:border-cyan-400/50'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {opt.label}
                  </button>
                );
              })}

              <div className="ml-auto flex gap-1.5">
                {['ALL', 'SLEEPER', 'SEATER'].map((seatOpt) => (
                  <button
                    key={seatOpt}
                    type="button"
                    onClick={() => setSeatFilter(seatOpt)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                      seatFilter === seatOpt
                        ? 'border-pink-400 bg-pink-500/20 text-pink-200'
                        : 'border-slate-700 bg-black/30 text-slate-300'
                    }`}
                  >
                    {seatOpt === 'ALL' ? 'Sleeper + Seater' : seatOpt}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-400">Popular Hubs:</span>
              {BUS_QUICK_CITIES.map((city) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => setBusQuery(city)}
                  className="rounded-lg border border-indigo-400/25 bg-black/30 px-2 py-0.5 text-[11px] font-semibold text-cyan-200 hover:border-cyan-400"
                >
                  {city}
                </button>
              ))}
            </div>
          </section>

          {busLoading && <LoadingCard lines={4} />}
          {!busLoading && busError && (
            <ErrorState code={busError.code} message={busError.message} onRetry={loadBuses} />
          )}

          {!busLoading && !busError && buses.length === 0 && (
            <EmptyState
              icon={Bus}
              title="No matching buses found"
              description="Try clearing the search box or switching between AC and Non-AC."
            />
          )}

          {!busLoading && !busError && buses.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2">
              {buses.map((bus) => {
                const isAc = bus.acType === 'AC';
                return (
                  <article
                    key={bus.id}
                    className="glass-colorful flex flex-col justify-between rounded-2xl border border-indigo-400/30 p-4 space-y-3"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-extrabold ${
                                isAc
                                  ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                                  : 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                              }`}
                            >
                              {isAc ? <Snowflake className="h-3 w-3" /> : <Wind className="h-3 w-3" />}
                              {isAc ? 'AC BUS' : 'NON-AC'}
                            </span>
                            <span className="rounded bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-slate-200">
                              {bus.busType}
                            </span>
                          </div>
                          <h3 className="mt-1.5 text-base font-extrabold text-white">
                            {bus.operator}
                          </h3>
                          <p className="text-[11px] text-slate-400 tabular-nums">
                            {bus.busNumber} · Rating ★ {bus.rating}
                          </p>
                        </div>

                        <div className="text-right tabular-nums">
                          <p className="text-lg font-extrabold text-amber-300">
                            ₹{bus.fareInr}
                          </p>
                          <p className="text-[11px] text-emerald-300 font-semibold">
                            {bus.seatsAvailable} seats left
                          </p>
                        </div>
                      </div>

                      <div className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-xs tabular-nums">
                        <p className="font-bold text-cyan-100">
                          {bus.from.name} ({bus.departureTime}) → {bus.to.name} ({bus.arrivalTime})
                          <span className="ml-2 text-slate-400">({bus.duration})</span>
                        </p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          Boarding: {bus.boardingPoints.join(' · ')}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {bus.amenities.map((a) => (
                          <span
                            key={a}
                            className="rounded-md border border-indigo-400/25 bg-black/25 px-2 py-0.5 text-[10px] font-semibold text-slate-200"
                          >
                            {a}
                          </span>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedBus(bus);
                        setBusBoarding(bus.boardingPoints[0] || '');
                        setBusSubmitErr('');
                      }}
                      className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-300 via-pink-400 to-cyan-300 text-xs font-extrabold text-slate-950 hover:brightness-110"
                    >
                      <TicketCheck className="h-4 w-4" />
                      Book {isAc ? 'AC' : 'Non-AC'} Seat · ₹{bus.fareInr}
                    </button>
                  </article>
                );
              })}
            </div>
          )}

          {/* Selected Bus Booking Modal / Sheet */}
          {selectedBus && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
              <form
                onSubmit={handleBookBus}
                className="glass-colorful w-full max-w-md rounded-2xl border border-amber-400/45 p-5 space-y-3.5 shadow-2xl"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-cyan-300">
                      {selectedBus.acType === 'AC' ? 'AC Bus Booking' : 'Non-AC Bus Booking'}
                    </p>
                    <h3 className="text-lg font-extrabold text-white">
                      {selectedBus.operator}
                    </h3>
                    <p className="text-xs text-slate-300">
                      {selectedBus.from.name} → {selectedBus.to.name} · {selectedBus.busType}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedBus(null)}
                    className="rounded-lg border border-slate-600 px-2.5 py-1 text-xs font-bold text-slate-300 hover:bg-slate-800"
                  >
                    Close
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-300">
                      Travel Date
                    </label>
                    <input
                      type="date"
                      value={busTravelDate}
                      onChange={(e) => setBusTravelDate(e.target.value)}
                      required
                      className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-[#0B1120] px-3 text-xs font-semibold text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-300">
                      Seats
                    </label>
                    <select
                      value={busSeats}
                      onChange={(e) => setBusSeats(Number(e.target.value))}
                      className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-[#0B1120] px-3 text-xs font-semibold text-slate-100"
                    >
                      {[1, 2, 3, 4, 5, 6].map((n) => (
                        <option key={n} value={n}>
                          {n} Seat{n > 1 ? 's' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-300">
                      Seat Preference
                    </label>
                    <select
                      value={busSeatPref}
                      onChange={(e) => setBusSeatPref(e.target.value)}
                      className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-[#0B1120] px-3 text-xs font-semibold text-slate-100"
                    >
                      <option value="Window">Window Seat</option>
                      <option value="Aisle">Aisle Seat</option>
                      <option value="Lower Sleeper">Lower Sleeper</option>
                      <option value="Upper Sleeper">Upper Sleeper</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-300">
                      Boarding Point
                    </label>
                    <select
                      value={busBoarding}
                      onChange={(e) => setBusBoarding(e.target.value)}
                      className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-[#0B1120] px-3 text-xs font-semibold text-slate-100"
                    >
                      {selectedBus.boardingPoints.map((bp) => (
                        <option key={bp} value={bp}>
                          {bp}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={busPaxName}
                    onChange={(e) => setBusPaxName(e.target.value)}
                    placeholder="Passenger Name"
                    className="min-h-[42px] rounded-xl border border-slate-700 bg-[#0B1120] px-3 text-xs font-semibold text-slate-100"
                  />
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={busPaxPhone}
                    onChange={(e) => setBusPaxPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="10-digit Mobile"
                    className="min-h-[42px] rounded-xl border border-slate-700 bg-[#0B1120] px-3 text-xs font-semibold text-slate-100 tabular-nums"
                  />
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={busPromoCode}
                    onChange={(e) => setBusPromoCode(e.target.value.toUpperCase())}
                    placeholder="Festival promo code (e.g. SANKRANTI20)"
                    className="min-h-[38px] flex-1 rounded-xl border border-pink-400/35 bg-[#0B1120] px-3 text-xs font-bold tracking-wider text-amber-200 placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-500"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      validateBusPromo(busPromoCode, busSeats * selectedBus.fareInr)
                    }
                    className="rounded-xl border border-pink-400/45 bg-pink-500/20 px-3 text-xs font-extrabold text-pink-200 hover:bg-pink-500/30"
                  >
                    Apply
                  </button>
                </div>
                {busPromoMsg && (
                  <p
                    className={`text-[11px] font-semibold ${
                      busAppliedOffer ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {busPromoMsg}
                  </p>
                )}

                <div className="rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-xs tabular-nums space-y-1">
                  <div className="flex justify-between text-slate-300">
                    <span>Ticket Fare ({busSeats} × ₹{selectedBus.fareInr})</span>
                    <span>₹{busSeats * selectedBus.fareInr}</span>
                  </div>
                  {busAppliedOffer && (
                    <div className="flex justify-between text-emerald-300 font-bold">
                      <span>Festival Discount ({busAppliedOffer.couponCode})</span>
                      <span>-₹{busAppliedOffer.discountAmount}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-400">
                    <span>Platform Fee {user?.isPro ? '(Pro Waived)' : ''}</span>
                    <span>₹{busFee}</span>
                  </div>
                  <div className="flex justify-between border-t border-white/10 pt-1 font-extrabold text-amber-300 text-sm">
                    <span>Total Payable</span>
                    <span>
                      ₹
                      {(busAppliedOffer
                        ? busAppliedOffer.finalBaseAmount
                        : busSeats * selectedBus.fareInr) + busFee}
                    </span>
                  </div>
                </div>

                {busSubmitErr && (
                  <p className="text-xs font-semibold text-rose-400" role="alert">
                    {busSubmitErr}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busSubmitting}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-300 via-pink-400 to-cyan-300 text-xs font-extrabold text-slate-950 hover:brightness-110 disabled:opacity-50"
                >
                  {busSubmitting
                    ? 'Booking...'
                    : `Confirm Bus Ticket · ₹${
                        (busAppliedOffer
                          ? busAppliedOffer.finalBaseAmount
                          : busSeats * selectedBus.fareInr) + busFee
                      }`}
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* Recent Metro & Bus Tickets */}
      {recentTickets.length > 0 && (
        <section className="glass-colorful rounded-2xl border border-indigo-400/25 p-4 space-y-2.5">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-100">
            <MapPin className="h-4 w-4 text-amber-300" />
            Recent Metro &amp; Bus Tickets ({recentTickets.length})
          </h3>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {recentTickets.slice(0, 6).map((tk) => (
              <div
                key={tk.ticketCode}
                className="rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-xs space-y-1 tabular-nums"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-amber-300">
                    {tk.ticketCode} · {tk.bookingType}
                    {tk.acType ? ` (${tk.acType === 'AC' ? 'AC' : 'Non-AC'})` : ''}
                  </span>
                  <span className="font-bold text-emerald-300">₹{tk.totalAmount}</span>
                </div>
                <p className="text-slate-200 font-semibold">
                  {tk.fromName} → {tk.toName}
                </p>
                <p className="text-[11px] text-slate-400">
                  {tk.city || tk.operator} · {tk.passengers} Pax · {tk.travelDate}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
