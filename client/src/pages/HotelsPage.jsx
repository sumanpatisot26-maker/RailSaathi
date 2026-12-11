import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Armchair,
  BedDouble,
  CheckCircle2,
  MapPin,
  Phone,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { apiRequest } from '../api/apiClient';
import { DemoBadge } from '../components/ui/DemoBadge';
import { EmptyState, ErrorState, LoadingCard } from '../components/ui/StateViews';
import { HotelCard } from '../components/hotels/HotelCard';
import { HotelBookingForm } from '../components/hotels/HotelBookingForm';

function addDays(isoDate, days) {
  const dt = new Date(`${isoDate}T00:00:00`);
  dt.setDate(dt.getDate() + days);
  return dt.toISOString().slice(0, 10);
}

const SAMPLE_PNR_CHIPS = [
  { pnr: '4218593041', label: '4218593041 (2A AC)' },
  { pnr: '8194027563', label: '8194027563 (SL)' },
  { pnr: '6503184920', label: '6503184920 (CC AC)' },
];

export function HotelsPage({ initialStayType = 'ALL' }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStation = (searchParams.get('station') || 'MMCT').toUpperCase();
  const defaultCheckIn = searchParams.get('checkIn') || '2026-12-05';
  const urlPnr = searchParams.get('pnr') || '';

  const [stations, setStations] = useState([]);
  const [stationCode, setStationCode] = useState(initialStation);
  const [stayType, setStayType] = useState(initialStayType);
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState('');
  const [maxDistance, setMaxDistance] = useState('');
  const [sortBy, setSortBy] = useState('distance_asc');

  const [hotels, setHotels] = useState([]);
  const [stationInfo, setStationInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedHotel, setSelectedHotel] = useState(null);
  const [slotType, setSlotType] = useState(
    initialStayType === 'WAITING_HALL' ? '4H_HALL' : '12H_SLOT'
  );
  const [pnr, setPnr] = useState(urlPnr);
  const [ticketClass, setTicketClass] = useState('2A');
  const [pnrCheckLoading, setPnrCheckLoading] = useState(false);
  const [pnrCheckError, setPnrCheckError] = useState('');
  const [pnrEligibility, setPnrEligibility] = useState(null);
  const [checkInDate, setCheckInDate] = useState(defaultCheckIn);
  const [checkOutDate, setCheckOutDate] = useState(addDays(defaultCheckIn, 1));
  const [guests, setGuests] = useState(1);
  const [rooms, setRooms] = useState(1);
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [pastBookings, setPastBookings] = useState([]);

  const loadStations = useCallback(async () => {
    try {
      const data = await apiRequest('/api/hotels/stations');
      setStations(data.stations || []);
    } catch {
      // Non-blocking station list fetch
    }
  }, []);

  const loadHotels = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        station: stationCode,
        stayType,
        sortBy,
      });
      if (maxPrice) qs.set('maxPrice', maxPrice);
      if (minRating) qs.set('minRating', minRating);
      if (maxDistance) qs.set('maxDistance', maxDistance);

      const data = await apiRequest(`/api/hotels?${qs.toString()}`);
      setHotels(data.hotels || []);
      setStationInfo(data.station || null);
    } catch (err) {
      setHotels([]);
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [stationCode, stayType, maxPrice, minRating, maxDistance, sortBy]);

  const loadBookings = useCallback(async () => {
    try {
      const data = await apiRequest('/api/hotels/bookings');
      setPastBookings(data.bookings || []);
    } catch {
      // Non-blocking booking history fetch
    }
  }, []);

  const handleVerifyPnr = useCallback(async (rawPnrInput) => {
    const clean = String(rawPnrInput ?? pnr)
      .replace(/\D/g, '')
      .slice(0, 10);
    setPnr(clean);
    setPnrCheckError('');
    if (!/^\d{10}$/.test(clean)) {
      setPnrEligibility(null);
      setPnrCheckError('Enter a valid 10-digit PNR number to verify waiting hall eligibility.');
      return;
    }

    setPnrCheckLoading(true);
    try {
      const data = await apiRequest(
        `/api/hotels/waiting-hall/check-pnr?pnr=${encodeURIComponent(clean)}`
      );
      setPnrEligibility(data);
      if (data.travelClass) setTicketClass(data.travelClass);
      if (data.passengerCount) setGuests(Math.min(6, Math.max(1, data.passengerCount)));
      if (data.recommendedStation) {
        setStationCode(data.recommendedStation);
      }
    } catch (err) {
      setPnrEligibility(null);
      setPnrCheckError(err.message || 'Could not verify PNR for waiting hall access.');
    } finally {
      setPnrCheckLoading(false);
    }
  }, [pnr]);

  useEffect(() => {
    setStayType(initialStayType);
    setSelectedHotel(null);
  }, [initialStayType]);

  useEffect(() => {
    if (urlPnr && /^\d{10}$/.test(urlPnr)) {
      handleVerifyPnr(urlPnr);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlPnr]);

  useEffect(() => {
    loadStations();
    loadBookings();
  }, [loadStations, loadBookings]);

  useEffect(() => {
    loadHotels();
  }, [loadHotels]);

  function handleSelectStation(code) {
    setStationCode(code);
    setSelectedHotel(null);
    setSearchParams({ station: code });
  }

  function handleResetFilters() {
    setStayType(initialStayType || 'ALL');
    setMaxPrice('');
    setMinRating('');
    setMaxDistance('');
    setSortBy('distance_asc');
  }

  function handlePickHotel(hotel) {
    setConfirmedBooking(null);
    setSubmitError('');
    setSlotType(
      hotel.stayType === 'WAITING_HALL'
        ? '4H_HALL'
        : hotel.stayType === 'DORMITORY'
        ? '12H_SLOT'
        : 'NIGHT'
    );
    setSelectedHotel(hotel);
    setTimeout(() => {
      document
        .getElementById('hotel-booking-form')
        ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  }

  async function handleBookingSubmit(e) {
    e.preventDefault();
    if (!selectedHotel) return;

    setSubmitting(true);
    setSubmitError('');
    try {
      const resolvedSlotType =
        selectedHotel.stayType === 'WAITING_HALL' || selectedHotel.stayType === 'DORMITORY'
          ? slotType
          : 'NIGHT';
      const res = await apiRequest('/api/hotels/bookings', {
        method: 'POST',
        body: JSON.stringify({
          hotelId: selectedHotel.id,
          slotType: resolvedSlotType,
          pnr,
          ticketClass,
          checkInDate,
          checkOutDate,
          guests,
          rooms,
          guestName,
          guestPhone,
        }),
      });
      setConfirmedBooking(res.booking);
      setSelectedHotel(null);
      loadBookings();
    } catch (err) {
      setSubmitError(err.message || 'Could not submit booking request.');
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

      <section className="rounded-2xl border border-slate-800 bg-[#131C31] p-4 sm:p-5">
        <h1 className="text-xl font-bold text-slate-50">
          Hotels, Dormitories &amp; Waiting Halls (PNR)
        </h1>
        <p className="mt-1 text-sm text-slate-300">
          Compare station-area hotels, railway retiring dormitories, and PNR-verified
          AC Upper-Class &amp; Sleeper Waiting Halls across major stations.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl border border-slate-800 bg-[#0B1120] p-1 sm:grid-cols-4">
          {[
            { id: 'ALL', label: 'All Stays' },
            { id: 'HOTEL', label: 'Hotels' },
            { id: 'DORMITORY', label: 'Dormitories' },
            { id: 'WAITING_HALL', label: 'Waiting Halls (PNR)' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStayType(tab.id)}
              className={`min-h-[40px] rounded-lg px-2 text-xs font-bold transition sm:text-sm ${
                stayType === tab.id
                  ? tab.id === 'WAITING_HALL'
                    ? 'bg-cyan-400 text-slate-950'
                    : 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {stayType === 'WAITING_HALL' && (
          <div className="mt-4 rounded-xl border border-cyan-500/40 bg-cyan-950/20 p-3.5 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-cyan-300">
                <ShieldCheck className="h-4 w-4" />
                Verify 10-Digit PNR for AC &amp; Sleeper Waiting Hall
              </p>
              <span className="text-[11px] font-semibold text-slate-400">
                AC PNR = Free AC Hall · SL PNR = Free Sleeper / ₹50 AC Upgrade
              </span>
            </div>

            <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                inputMode="numeric"
                maxLength={10}
                value={pnr}
                onChange={(e) => setPnr(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="Enter 10-digit PNR (e.g. 4218593041)"
                className="min-h-[42px] flex-1 rounded-xl border border-slate-700 bg-[#0B1120] px-3.5 text-sm font-semibold text-slate-100 focus:border-cyan-400 focus:outline-none tabular-nums"
              />
              <button
                type="button"
                disabled={pnrCheckLoading}
                onClick={() => handleVerifyPnr(pnr)}
                className="min-h-[42px] shrink-0 rounded-xl bg-cyan-400 px-4 text-xs font-extrabold text-slate-950 hover:bg-cyan-300 disabled:opacity-50 sm:text-sm"
              >
                {pnrCheckLoading ? 'Checking PNR...' : 'Check PNR Access'}
              </button>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-400">Quick PNR:</span>
              {SAMPLE_PNR_CHIPS.map((chip) => (
                <button
                  key={chip.pnr}
                  type="button"
                  onClick={() => handleVerifyPnr(chip.pnr)}
                  className="rounded-lg border border-slate-700 bg-[#0B1120] px-2.5 py-1 text-[11px] font-semibold text-cyan-200 hover:border-cyan-400 tabular-nums"
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {pnrCheckError && (
              <p className="mt-2 text-xs font-semibold text-rose-400" role="alert">
                {pnrCheckError}
              </p>
            )}

            {pnrEligibility && (
              <div className="mt-3 rounded-xl border border-emerald-500/35 bg-emerald-950/30 p-3 text-xs text-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-emerald-300">
                    PNR {pnrEligibility.pnr} · {pnrEligibility.trainName} (
                    {pnrEligibility.travelClass})
                  </span>
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 font-bold text-emerald-200">
                    {pnrEligibility.isAcEligible
                      ? 'AC + Sleeper Hall FREE'
                      : 'Sleeper FREE · AC Hall ₹50/pax'}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-300">
                  {pnrEligibility.classLabel}
                  {pnrEligibility.recommendedStation
                    ? ` · Auto-selected station: ${pnrEligibility.recommendedStation}`
                    : ''}
                </p>
              </div>
            )}
          </div>
        )}

        <div className="mt-4">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <MapPin className="h-3.5 w-3.5 text-amber-400" />
            Destination Station
          </p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {stations.map((st) => (
              <button
                key={st.code}
                type="button"
                onClick={() => handleSelectStation(st.code)}
                className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                  stationCode === st.code
                    ? 'border-amber-400 bg-amber-500 text-slate-950'
                    : 'border-slate-700 bg-[#0B1120] text-slate-200 hover:border-slate-500'
                }`}
              >
                {st.name} ({st.code})
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 border-t border-slate-800 pt-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <SlidersHorizontal className="h-3.5 w-3.5 text-amber-400" />
              Filters &amp; Sort
            </span>
            {(stayType !== 'ALL' || maxPrice || minRating || maxDistance) && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs font-semibold text-amber-300 hover:underline"
              >
                Reset
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <select
              aria-label="Max price"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="min-h-[42px] rounded-xl border border-slate-700 bg-[#0B1120] px-3 text-xs font-semibold text-slate-100 focus:border-amber-400 focus:outline-none"
            >
              <option value="">Max Price: Any</option>
              <option value="500">Up to ₹500 (Dorm)</option>
              <option value="2000">Up to ₹2,000</option>
              <option value="3000">Up to ₹3,000</option>
              <option value="5000">Up to ₹5,000</option>
            </select>

            <select
              aria-label="Minimum rating"
              value={minRating}
              onChange={(e) => setMinRating(e.target.value)}
              className="min-h-[42px] rounded-xl border border-slate-700 bg-[#0B1120] px-3 text-xs font-semibold text-slate-100 focus:border-amber-400 focus:outline-none"
            >
              <option value="">Rating: Any</option>
              <option value="4.0">4.0★ &amp; above</option>
              <option value="4.3">4.3★ &amp; above</option>
              <option value="4.5">4.5★ &amp; above</option>
            </select>

            <select
              aria-label="Max distance from station"
              value={maxDistance}
              onChange={(e) => setMaxDistance(e.target.value)}
              className="min-h-[42px] rounded-xl border border-slate-700 bg-[#0B1120] px-3 text-xs font-semibold text-slate-100 focus:border-amber-400 focus:outline-none"
            >
              <option value="">Distance: Any</option>
              <option value="0.2">Inside Station (0.2 km)</option>
              <option value="0.7">Within 0.7 km</option>
              <option value="1.5">Within 1.5 km</option>
            </select>

            <select
              aria-label="Sort stays"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="min-h-[42px] rounded-xl border border-slate-700 bg-[#0B1120] px-3 text-xs font-semibold text-slate-100 focus:border-amber-400 focus:outline-none"
            >
              <option value="distance_asc">Sort: Nearest</option>
              <option value="price_asc">Sort: Lowest Price</option>
              <option value="rating_desc">Sort: Top Rated</option>
            </select>
          </div>
        </div>
      </section>

      {confirmedBooking && (
        <section className="rounded-2xl border border-emerald-500/45 bg-emerald-950/30 p-5">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-400" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-emerald-200">
                  {confirmedBooking.stayType === 'WAITING_HALL'
                    ? `${confirmedBooking.hallClass === 'AC' ? 'AC' : 'Sleeper'} Waiting Hall Pass Confirmed`
                    : confirmedBooking.stayType === 'DORMITORY'
                    ? 'Dormitory Booking Requested'
                    : 'Booking Request Sent'}{' '}
                  · {confirmedBooking.bookingCode}
                </h2>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                  {confirmedBooking.status}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-200">
                <strong>{confirmedBooking.hotelName}</strong> ({confirmedBooking.stationCode}) ·{' '}
                {confirmedBooking.slotType === '4H_HALL'
                  ? `4-Hour Hall Pass (${confirmedBooking.checkInDate})`
                  : confirmedBooking.slotType === '8H_HALL'
                  ? `8-Hour Hall Pass (${confirmedBooking.checkInDate})`
                  : confirmedBooking.slotType === '12H_SLOT'
                  ? `12-Hour Slot on ${confirmedBooking.checkInDate}`
                  : confirmedBooking.slotType === '24H_SLOT'
                  ? `24-Hour Slot from ${confirmedBooking.checkInDate}`
                  : `${confirmedBooking.checkInDate} to ${confirmedBooking.checkOutDate}`}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-300 tabular-nums">
                <span>
                  {confirmedBooking.estimatedTotal === 0
                    ? 'Entry Fee: FREE (PNR Verified)'
                    : `Estimated Total: ₹${confirmedBooking.estimatedTotal.toLocaleString('en-IN')}`}{' '}
                  · Guest: {confirmedBooking.guestName}
                  {confirmedBooking.pnr ? ` · PNR: ${confirmedBooking.pnr}` : ''}
                </span>
                {confirmedBooking.hotelPhone && (
                  <a
                    href={`tel:${confirmedBooking.hotelPhone}`}
                    className="inline-flex items-center gap-1 font-bold text-amber-300 hover:underline"
                  >
                    <Phone className="h-3 w-3" />
                    {confirmedBooking.hotelPhone}
                  </a>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
        <div className="space-y-4">
          {loading && <LoadingCard lines={5} />}

          {!loading && error && (
            <ErrorState
              code={error.code}
              status={error.status}
              endpoint={error.endpoint}
              detail={error.detail}
              message={error.message}
              onRetry={loadHotels}
            />
          )}

          {!loading && !error && hotels.length === 0 && (
            <EmptyState
              icon={BedDouble}
              title="No stays match these filters"
              description={`No hotels or dormitories near ${
                stationInfo?.name || stationCode
              } matched your filters.`}
              action={
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="min-h-[44px] rounded-xl bg-amber-500/15 px-4 py-2 text-sm font-semibold text-amber-300 hover:bg-amber-500/25"
                >
                  Reset Filters
                </button>
              }
            />
          )}

          {!loading && !error && hotels.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-1">
              {hotels.map((hotel) => (
                <HotelCard
                  key={hotel.id}
                  hotel={hotel}
                  isSelected={selectedHotel?.id === hotel.id}
                  onSelect={handlePickHotel}
                />
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4 lg:sticky lg:top-6">
          <HotelBookingForm
            hotel={selectedHotel}
            slotType={slotType}
            setSlotType={setSlotType}
            pnr={pnr}
            setPnr={setPnr}
            ticketClass={ticketClass}
            setTicketClass={setTicketClass}
            checkInDate={checkInDate}
            setCheckInDate={setCheckInDate}
            checkOutDate={checkOutDate}
            setCheckOutDate={setCheckOutDate}
            guests={guests}
            setGuests={setGuests}
            rooms={rooms}
            setRooms={setRooms}
            guestName={guestName}
            setGuestName={setGuestName}
            guestPhone={guestPhone}
            setGuestPhone={setGuestPhone}
            submitting={submitting}
            submitError={submitError}
            onClose={() => setSelectedHotel(null)}
            onSubmit={handleBookingSubmit}
          />

          {!selectedHotel && (
            <div className="hidden lg:block rounded-2xl border border-dashed border-slate-800 bg-[#131C31]/50 p-6 text-center">
              {stayType === 'WAITING_HALL' ? (
                <Armchair className="mx-auto h-7 w-7 text-cyan-400" />
              ) : (
                <BedDouble className="mx-auto h-7 w-7 text-slate-500" />
              )}
              <p className="mt-2 text-sm font-semibold text-slate-200">
                Select a hotel, dormitory, or waiting hall
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Tap &ldquo;Book Hall Pass (PNR)&rdquo;, &ldquo;Book Dormitory Bed&rdquo;,
                or &ldquo;Request Booking&rdquo; to confirm your entry or room.
              </p>
            </div>
          )}

          {pastBookings.length > 0 && (
            <section className="rounded-2xl border border-slate-800 bg-[#131C31] p-4 sm:p-5">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-100">
                <BedDouble className="h-4 w-4 text-amber-400" />
                Recent Booking Requests ({pastBookings.length})
              </h3>
              <div className="mt-3 space-y-2.5">
                {pastBookings.map((b) => (
                  <div
                    key={b.bookingCode}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#0B1120]/70 p-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-slate-100 tabular-nums">
                        {b.bookingCode} · {b.hotelName}
                      </p>
                      <p className="mt-0.5 text-slate-400 tabular-nums">
                        {b.stationName} ({b.stationCode}) ·{' '}
                        {b.slotType === '4H_HALL'
                          ? `4h Hall Pass (${b.checkInDate})`
                          : b.slotType === '8H_HALL'
                          ? `8h Hall Pass (${b.checkInDate})`
                          : b.slotType === '12H_SLOT'
                          ? `12h Slot (${b.checkInDate})`
                          : b.slotType === '24H_SLOT'
                          ? `24h Slot (${b.checkInDate})`
                          : `${b.checkInDate} → ${b.checkOutDate}`}
                        {b.pnr ? ` · PNR ${b.pnr}` : ''}
                      </p>
                      {b.hotelPhone && (
                        <p className="mt-0.5 text-[11px] text-amber-300 tabular-nums">
                          Tel: {b.hotelPhone}
                        </p>
                      )}
                    </div>
                    <div className="text-right tabular-nums">
                      <p className="font-bold text-amber-300">
                        {b.estimatedTotal === 0
                          ? 'FREE'
                          : `₹${b.estimatedTotal.toLocaleString('en-IN')}`}
                      </p>
                      <p className="text-[11px] text-emerald-300">{b.status}</p>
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
