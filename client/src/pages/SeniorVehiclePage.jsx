import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Accessibility,
  ArrowLeft,
  CheckCircle2,
  Clock,
  HeartHandshake,
  PhoneCall,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { apiRequest } from '../api/apiClient';
import { useAuth } from '../context/AuthContext';
import { DemoBadge } from '../components/ui/DemoBadge';
import { ErrorState, LoadingCard } from '../components/ui/StateViews';

export function SeniorVehiclePage() {
  const { user } = useAuth();
  const [stationCode, setStationCode] = useState('VSKP');
  const [directory, setDirectory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [vehicleType, setVehicleType] = useState('BATTERY_BUGGY');
  const [pickupPoint, setPickupPoint] = useState('');
  const [dropPoint, setDropPoint] = useState('Coach Door / Boarding Berth');
  const [trainNumber, setTrainNumber] = useState('');
  const [coachAndSeat, setCoachAndSeat] = useState('');
  const [seniorName, setSeniorName] = useState('');
  const [passengerAge, setPassengerAge] = useState('68');
  const [passengers, setPassengers] = useState(1);
  const [attendantNeeded, setAttendantNeeded] = useState(true);
  const [contactPhone, setContactPhone] = useState(() => user?.phone || '');
  const [serviceDate, setServiceDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [pickupTime, setPickupTime] = useState('10:30');
  const [promoCode, setPromoCode] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmed, setConfirmed] = useState(null);
  const [recentBookings, setRecentBookings] = useState([]);

  useEffect(() => {
    if (user?.phone && !contactPhone) {
      setContactPhone(user.phone);
    }
  }, [user, contactPhone]);

  const loadDirectory = useCallback(async (code) => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest(
        `/api/assistance?station=${encodeURIComponent(code)}`
      );
      setDirectory(data);
      if (data.activeStation?.pickupPoints?.length > 0) {
        setPickupPoint(data.activeStation.pickupPoints[0]);
      }
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadBookings = useCallback(async () => {
    try {
      const res = await apiRequest('/api/assistance/bookings');
      setRecentBookings(res.bookings || []);
    } catch {
      // Non-blocking recent fetch
    }
  }, []);

  useEffect(() => {
    loadDirectory(stationCode);
    loadBookings();
  }, [stationCode, loadDirectory, loadBookings]);

  const activeStation = directory?.activeStation;
  const vehicles = directory?.vehicles || [];
  const selectedVehicle =
    vehicles.find((v) => v.id === vehicleType) || vehicles[0];

  const ageNum = Number(passengerAge) || 0;
  const isSuperSeniorFree = ageNum >= 80;
  const rawBaseFare = isSuperSeniorFree
    ? 0
    : (selectedVehicle?.pricePerPax || 40) * passengers;
  const fee = user?.isPro || isSuperSeniorFree ? 0 : 5;
  const estTotal = rawBaseFare + fee;

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError('');
    try {
      const res = await apiRequest('/api/assistance/bookings', {
        method: 'POST',
        body: JSON.stringify({
          stationCode,
          vehicleType,
          pickupPoint,
          dropPoint,
          trainNumber,
          coachAndSeat,
          seniorName,
          passengerAge: ageNum,
          passengers,
          attendantNeeded,
          contactPhone,
          serviceDate,
          pickupTime,
          promoCode: promoCode.trim(),
        }),
      });
      setConfirmed(res.booking);
      loadBookings();
    } catch (err) {
      setSubmitError(err.message || 'Could not confirm station vehicle booking.');
    } finally {
      setSubmitting(false);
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
        <DemoBadge />
      </div>

      {/* Header */}
      <section className="glass-colorful rounded-2xl border border-emerald-400/35 p-4 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-extrabold text-gradient-aurora sm:text-2xl">
              <Accessibility className="h-6 w-6 text-emerald-300" />
              Old Age &amp; Senior Citizen Station Vehicle Booking
            </h1>
            <p className="mt-1 text-xs text-cyan-100/90 sm:text-sm">
              Book <strong className="text-amber-200">Battery-Operated Platform Buggies</strong>,{' '}
              <strong className="text-emerald-200">Wheelchair + Attendant</strong>, or{' '}
              <strong className="text-pink-200">Gate-to-Metro Shuttles</strong> right to the coach
              door. <span className="font-bold text-emerald-300">Free ride for age 80+!</span>
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/45 bg-emerald-500/20 px-3 py-1 text-xs font-extrabold text-emerald-200">
            <HeartHandshake className="h-3.5 w-3.5" />
            Senior Priority (55+ yrs)
          </span>
        </div>
      </section>

      {loading && <LoadingCard lines={5} />}
      {!loading && error && (
        <ErrorState
          code={error.code}
          message={error.message}
          onRetry={() => loadDirectory(stationCode)}
        />
      )}

      {!loading && !error && directory && (
        <div className="space-y-5">
          {/* Station Picker & Desk Helpline */}
          <section className="glass-colorful rounded-2xl border border-indigo-400/30 p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="assist-station"
                className="text-sm font-extrabold text-cyan-200"
              >
                1. Choose Railway Station ({directory.stations.length} Stations)
              </label>
              {activeStation && (
                <a
                  href={`tel:${activeStation.helplinePhone.replace(/[^+\d]/g, '')}`}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-500/20 px-3 text-xs font-extrabold text-emerald-200 hover:bg-emerald-500/30 tabular-nums"
                >
                  <PhoneCall className="h-3.5 w-3.5" />
                  Call Assist Desk: {activeStation.helplinePhone}
                </a>
              )}
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
              {directory.stations.map((st) => {
                const selected = st.code === stationCode;
                return (
                  <button
                    key={st.code}
                    type="button"
                    onClick={() => setStationCode(st.code)}
                    className={`shrink-0 rounded-xl border px-3 py-2 text-left text-xs transition ${
                      selected
                        ? 'border-emerald-300 bg-emerald-400 text-slate-950 font-extrabold'
                        : 'border-indigo-400/30 bg-black/30 text-slate-200 hover:border-emerald-400/50'
                    }`}
                  >
                    <span className="block">{st.name}</span>
                    <span
                      className={`block text-[10px] ${
                        selected ? 'text-slate-900' : 'text-slate-400'
                      }`}
                    >
                      {st.code} · {st.operatingHours}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Vehicle Options Grid */}
          <section className="grid gap-3 md:grid-cols-3">
            {vehicles.map((v) => {
              const isSelected = vehicleType === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setVehicleType(v.id)}
                  className={`glass-colorful flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                    isSelected
                      ? 'border-amber-300 ring-2 ring-pink-400/70'
                      : 'border-indigo-400/25 hover:border-cyan-400/50'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-cyan-500/20 px-2.5 py-0.5 text-[10px] font-extrabold text-cyan-200">
                        {v.badge}
                      </span>
                      <span className="text-lg font-extrabold text-amber-300 tabular-nums">
                        {isSuperSeniorFree ? 'FREE (80+)' : `₹${v.pricePerPax}`}
                      </span>
                    </div>
                    <h2 className="text-sm font-extrabold text-white">{v.name}</h2>
                    <p className="flex items-center gap-1.5 text-[11px] text-emerald-300 font-semibold tabular-nums">
                      <Clock className="h-3 w-3" />
                      Arrives in ~{v.etaMinutes} min · {v.capacity}
                    </p>
                    <ul className="space-y-1 pt-1 text-xs text-slate-300">
                      {v.features.map((f) => (
                        <li key={f} className="flex items-start gap-1.5">
                          <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-amber-300" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="mt-3 pt-2 border-t border-white/10 text-xs font-extrabold text-amber-200">
                    {isSelected ? '✓ Selected Vehicle' : 'Tap to Select'}
                  </div>
                </button>
              );
            })}
          </section>

          {confirmed && (
            <div
              role="status"
              className="glass-colorful rounded-2xl border border-emerald-400/55 p-4 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-2 text-base font-extrabold text-emerald-200">
                  <CheckCircle2 className="h-5 w-5" />
                  Station Vehicle Dispatched · {confirmed.vehicleName}
                </p>
                <span className="rounded-lg bg-emerald-500/25 px-2.5 py-0.5 text-xs font-extrabold text-emerald-200 tabular-nums">
                  {confirmed.bookingCode}
                </span>
              </div>
              <p className="text-xs text-slate-200 tabular-nums">
                Passenger: <strong>{confirmed.seniorName}</strong> ({confirmed.passengerAge} yrs) ·{' '}
                {confirmed.stationName} ({confirmed.stationCode}) · Pickup:{' '}
                <strong>{confirmed.pickupPoint}</strong> → <strong>{confirmed.dropPoint}</strong> ·{' '}
                {confirmed.serviceDate} at {confirmed.pickupTime} · Paid:{' '}
                <strong className="text-amber-300">₹{confirmed.totalAmount}</strong>
              </p>
              {confirmed.helplinePhone && (
                <p className="text-xs text-cyan-200 tabular-nums">
                  Booth Contact:{' '}
                  <a
                    href={`tel:${confirmed.helplinePhone.replace(/[^+\d]/g, '')}`}
                    className="font-bold underline"
                  >
                    {confirmed.helplinePhone}
                  </a>
                </p>
              )}
            </div>
          )}

          {/* Senior Citizen Vehicle Booking Form */}
          <form
            onSubmit={handleSubmit}
            className="glass-colorful rounded-2xl border border-pink-400/35 p-4 sm:p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-extrabold text-gradient-sunset sm:text-lg">
                2. Senior Citizen Pickup &amp; Coach Details
              </h3>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
                Free for Age 80+
              </span>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Senior Citizen Name
                </label>
                <input
                  type="text"
                  required
                  value={seniorName}
                  onChange={(e) => setSeniorName(e.target.value)}
                  placeholder="e.g. Ramesh Rao"
                  className="min-h-[46px] w-full rounded-xl border border-indigo-400/35 bg-[#0B1120] px-3.5 text-sm font-semibold text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Age (55–115 · 80+ Free)
                </label>
                <input
                  type="number"
                  required
                  min={55}
                  max={115}
                  value={passengerAge}
                  onChange={(e) => setPassengerAge(e.target.value)}
                  className="min-h-[46px] w-full rounded-xl border border-indigo-400/35 bg-[#0B1120] px-3.5 text-sm font-semibold text-slate-100 tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Contact Mobile (10-digit)
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={contactPhone}
                  onChange={(e) =>
                    setContactPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
                  }
                  placeholder="9876543210"
                  className="min-h-[46px] w-full rounded-xl border border-indigo-400/35 bg-[#0B1120] px-3.5 text-sm font-semibold text-slate-100 tabular-nums"
                />
              </div>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Pickup Gate / Location ({activeStation?.code})
                </label>
                <select
                  value={pickupPoint}
                  onChange={(e) => setPickupPoint(e.target.value)}
                  className="min-h-[46px] w-full rounded-xl border border-indigo-400/35 bg-[#0B1120] px-3.5 text-sm font-semibold text-slate-100"
                >
                  {(activeStation?.pickupPoints || []).map((pt) => (
                    <option key={pt} value={pt}>
                      {pt}
                    </option>
                  ))}
                  <option value="Direct Coach Door">Direct Coach Door (Arrival Pickup)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Drop Point
                </label>
                <select
                  value={dropPoint}
                  onChange={(e) => setDropPoint(e.target.value)}
                  className="min-h-[46px] w-full rounded-xl border border-indigo-400/35 bg-[#0B1120] px-3.5 text-sm font-semibold text-slate-100"
                >
                  <option value="Coach Door / Boarding Berth">Coach Door / Boarding Berth</option>
                  <option value="Station Main Exit / Taxi Porch">
                    Station Main Exit / Taxi Porch
                  </option>
                  <option value="Nearest Metro Gate">Nearest Metro Gate</option>
                  <option value="Station Retiring Dormitory">
                    Station Retiring Dormitory
                  </option>
                </select>
              </div>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Train No. (Optional)
                </label>
                <input
                  type="text"
                  maxLength={5}
                  value={trainNumber}
                  onChange={(e) =>
                    setTrainNumber(e.target.value.replace(/\D/g, '').slice(0, 5))
                  }
                  placeholder="17015"
                  className="min-h-[44px] w-full rounded-xl border border-indigo-400/35 bg-[#0B1120] px-3 text-sm font-semibold text-slate-100 tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Coach / Berth
                </label>
                <input
                  type="text"
                  value={coachAndSeat}
                  onChange={(e) => setCoachAndSeat(e.target.value.toUpperCase())}
                  placeholder="B2 / 21"
                  className="min-h-[44px] w-full rounded-xl border border-indigo-400/35 bg-[#0B1120] px-3 text-sm font-semibold text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Service Date
                </label>
                <input
                  type="date"
                  value={serviceDate}
                  onChange={(e) => setServiceDate(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-indigo-400/35 bg-[#0B1120] px-3 text-xs font-semibold text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Pickup Time
                </label>
                <input
                  type="time"
                  value={pickupTime}
                  onChange={(e) => setPickupTime(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-indigo-400/35 bg-[#0B1120] px-3 text-sm font-semibold text-slate-100"
                />
              </div>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-3 sm:items-center">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Seats Needed (Senior + Companion)
                </label>
                <select
                  value={passengers}
                  onChange={(e) => setPassengers(Number(e.target.value))}
                  className="min-h-[44px] w-full rounded-xl border border-indigo-400/35 bg-[#0B1120] px-3 text-sm font-semibold text-slate-100"
                >
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n} value={n}>
                      {n} Seat{n > 1 ? 's' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Festival Promo Code (Optional)
                </label>
                <input
                  type="text"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                  placeholder="e.g. SANKRANTI20"
                  className="min-h-[44px] w-full rounded-xl border border-pink-400/35 bg-[#0B1120] px-3 text-xs font-bold tracking-wider text-amber-200 placeholder:font-normal placeholder:tracking-normal"
                />
              </div>
              <label className="flex items-center gap-2.5 pt-4 text-xs font-bold text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={attendantNeeded}
                  onChange={(e) => setAttendantNeeded(e.target.checked)}
                  className="h-4 w-4 accent-emerald-400"
                />
                Include attendant to help board coach
              </label>
            </div>

            <div className="rounded-xl border border-white/15 bg-black/35 px-4 py-3 text-xs tabular-nums space-y-1">
              <div className="flex justify-between text-slate-300">
                <span>
                  Vehicle Charge ({passengers} seat{passengers > 1 ? 's' : ''})
                  {isSuperSeniorFree ? ' · 80+ Senior Free Pass' : ''}
                </span>
                <span>₹{rawBaseFare}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Platform Fee {user?.isPro || isSuperSeniorFree ? '(Waived)' : ''}</span>
                <span>₹{fee}</span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-1 text-sm font-extrabold text-amber-300">
                <span>Total Estimated</span>
                <span>₹{estTotal}</span>
              </div>
            </div>

            {submitError && (
              <p className="text-xs font-semibold text-rose-400" role="alert">
                {submitError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 via-cyan-400 to-amber-300 text-sm font-extrabold text-slate-950 shadow hover:brightness-110 disabled:opacity-50"
            >
              <Accessibility className="h-4 w-4" />
              {submitting
                ? 'Booking Station Vehicle...'
                : `Confirm Station Vehicle · ₹${estTotal}`}
            </button>
          </form>

          {recentBookings.length > 0 && (
            <section className="glass-colorful rounded-2xl border border-indigo-400/25 p-4 space-y-2.5">
              <h3 className="text-sm font-extrabold text-slate-100">
                Recent Senior Station Vehicle Bookings ({recentBookings.length})
              </h3>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {recentBookings.slice(0, 6).map((bk) => (
                  <div
                    key={bk.bookingCode}
                    className="rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-xs space-y-1 tabular-nums"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-emerald-300">
                        {bk.bookingCode} · {bk.stationCode}
                      </span>
                      <span className="font-bold text-amber-300">₹{bk.totalAmount}</span>
                    </div>
                    <p className="font-semibold text-white">
                      {bk.seniorName} ({bk.passengerAge} yrs) · {bk.vehicleName}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {bk.pickupPoint} → {bk.dropPoint} · {bk.serviceDate} {bk.pickupTime}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
