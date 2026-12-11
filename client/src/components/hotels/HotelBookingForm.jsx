import { Calendar, CheckCircle2, Phone, X } from 'lucide-react';

function calculateNights(checkIn, checkOut) {
  const start = new Date(`${checkIn}T00:00:00`);
  const end = new Date(`${checkOut}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  return Math.max(0, Math.round((end - start) / (1000 * 60 * 60 * 24)));
}

const AC_SET = new Set(['1A', '2A', '3A', '3E', 'EC', 'CC', 'EV']);

export function HotelBookingForm({
  hotel,
  slotType,
  setSlotType,
  pnr,
  setPnr,
  ticketClass = 'SL',
  setTicketClass,
  checkInDate,
  setCheckInDate,
  checkOutDate,
  setCheckOutDate,
  guests,
  setGuests,
  rooms,
  setRooms,
  guestName,
  setGuestName,
  guestPhone,
  setGuestPhone,
  submitting,
  submitError,
  onClose,
  onSubmit,
}) {
  if (!hotel) return null;

  const isDorm = hotel.stayType === 'DORMITORY';
  const isHall = hotel.stayType === 'WAITING_HALL';
  const activeSlot = isDorm ? slotType : isHall ? slotType : 'NIGHT';
  const nights =
    activeSlot === 'NIGHT' ? calculateNights(checkInDate, checkOutDate) : 1;

  const hasAcTicket = AC_SET.has(String(ticketClass || 'SL').toUpperCase());
  let estimatedTotal = 0;
  if (isHall) {
    estimatedTotal = hotel.hallClass === 'AC' ? (hasAcTicket ? 0 : guests * 50) : 0;
  } else if (activeSlot === '12H_SLOT') {
    estimatedTotal =
      rooms * (hotel.slotPrice12h || Math.round(hotel.pricePerNight * 0.6));
  } else if (activeSlot === '24H_SLOT') {
    estimatedTotal = rooms * hotel.pricePerNight;
  } else if (nights > 0) {
    estimatedTotal = nights * rooms * hotel.pricePerNight;
  }

  return (
    <section
      id="hotel-booking-form"
      className="rounded-2xl border border-amber-500/45 bg-[#131C31] p-5 shadow-lg shadow-black/30"
    >
      <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
            {isHall
              ? `${hotel.hallClass === 'AC' ? 'AC' : 'Sleeper'} Waiting Hall PNR Pass`
              : isDorm
              ? 'Train Dormitory Bed Booking'
              : 'Hotel Booking Request'}
          </p>
          <h3 className="mt-0.5 text-lg font-bold text-slate-50">{hotel.name}</h3>
          <p className="text-xs text-slate-400">
            {hotel.roomType} ·{' '}
            {isHall
              ? hotel.hallClass === 'AC'
                ? 'Free w/ AC PNR · ₹50/pax SL Upgrade'
                : 'Free Entry w/ Valid PNR'
              : isDorm && hotel.slotPrice12h
              ? `₹${hotel.slotPrice12h}/12h or ₹${hotel.pricePerNight}/24h`
              : `₹${hotel.pricePerNight.toLocaleString('en-IN')}/night`}
          </p>
          {hotel.phone && (
            <a
              href={`tel:${hotel.phone}`}
              className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-emerald-300 hover:underline tabular-nums"
            >
              <Phone className="h-3 w-3" />
              Desk Contact: {hotel.phone}
            </a>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close booking form"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <form onSubmit={onSubmit} className="mt-4 space-y-3.5">
        {isHall && (
          <div>
            <p className="mb-1.5 text-xs font-semibold text-slate-300">
              Waiting Hall Duration Slot
            </p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: '4H_HALL', label: '4 Hours Pass' },
                { id: '8H_HALL', label: '8 Hours Pass' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSlotType(opt.id)}
                  className={`min-h-[40px] rounded-xl border px-2 text-xs font-bold transition ${
                    activeSlot === opt.id
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                      : 'border-slate-700 bg-[#0B1120] text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {isDorm && (
          <div>
            <p className="mb-1.5 text-xs font-semibold text-slate-300">
              Dormitory Duration Slot
            </p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: '12H_SLOT', label: `12 Hours (₹${hotel.slotPrice12h || 200})` },
                { id: '24H_SLOT', label: `24 Hours (₹${hotel.pricePerNight})` },
                { id: 'NIGHT', label: 'Multi-Night' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSlotType(opt.id)}
                  className={`min-h-[40px] rounded-xl border px-2 text-xs font-bold transition tabular-nums ${
                    activeSlot === opt.id
                      ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                      : 'border-slate-700 bg-[#0B1120] text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className={`grid gap-3 ${activeSlot === 'NIGHT' ? 'sm:grid-cols-2' : ''}`}>
          <div>
            <label htmlFor="hotel-checkin" className="mb-1 block text-xs text-slate-400">
              {isDorm ? 'Check-in / Arrival Date *' : 'Check-in Date *'}
            </label>
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="hotel-checkin"
                type="date"
                required
                value={checkInDate}
                onChange={(e) => setCheckInDate(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0B1120] pl-9 pr-3 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          {activeSlot === 'NIGHT' && (
            <div>
              <label htmlFor="hotel-checkout" className="mb-1 block text-xs text-slate-400">
                Check-out Date *
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="hotel-checkout"
                  type="date"
                  required
                  value={checkOutDate}
                  onChange={(e) => setCheckOutDate(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0B1120] pl-9 pr-3 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>

        <div className={`grid gap-3 ${isDorm || isHall ? 'sm:grid-cols-3' : 'grid-cols-2'}`}>
          <div>
            <label htmlFor="hotel-guests" className="mb-1 block text-xs text-slate-400">
              {isHall ? 'Passengers' : 'Guests'}
            </label>
            <select
              id="hotel-guests"
              value={guests}
              onChange={(e) => setGuests(Number(e.target.value))}
              className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0B1120] px-3 text-sm font-semibold text-slate-100 focus:border-amber-400 focus:outline-none"
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n} {isHall ? 'Passenger' : 'Guest'}
                  {n > 1 ? 's' : ''}
                </option>
              ))}
            </select>
          </div>

          {!isHall ? (
            <div>
              <label htmlFor="hotel-rooms" className="mb-1 block text-xs text-slate-400">
                {isDorm ? 'Dormitory Beds' : 'Rooms'}
              </label>
              <select
                id="hotel-rooms"
                value={rooms}
                onChange={(e) => setRooms(Number(e.target.value))}
                className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0B1120] px-3 text-sm font-semibold text-slate-100 focus:border-amber-400 focus:outline-none"
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n} {isDorm ? `Bed${n > 1 ? 's' : ''}` : `Room${n > 1 ? 's' : ''}`}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label htmlFor="hall-ticket-class" className="mb-1 block text-xs text-slate-400">
                PNR Class *
              </label>
              <select
                id="hall-ticket-class"
                value={ticketClass}
                onChange={(e) => setTicketClass?.(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0B1120] px-3 text-sm font-semibold text-slate-100 focus:border-cyan-400 focus:outline-none"
              >
                {['1A', '2A', '3A', '3E', 'EC', 'CC', 'EV', 'SL'].map((cls) => (
                  <option key={cls} value={cls}>
                    {cls} {AC_SET.has(cls) ? '(AC Class)' : '(Sleeper)'}
                  </option>
                ))}
              </select>
            </div>
          )}

          {(isDorm || isHall) && (
            <div>
              <label htmlFor="dorm-pnr" className="mb-1 block text-xs text-slate-400">
                {isHall ? '10-Digit PNR *' : 'PNR (Optional)'}
              </label>
              <input
                id="dorm-pnr"
                type="text"
                inputMode="numeric"
                required={isHall}
                maxLength={10}
                value={pnr}
                onChange={(e) => setPnr(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="10-digit PNR"
                className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0B1120] px-3 text-sm text-slate-100 focus:border-amber-400 focus:outline-none tabular-nums"
              />
            </div>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="hotel-guest-name" className="mb-1 block text-xs text-slate-400">
              Guest Full Name *
            </label>
            <input
              id="hotel-guest-name"
              type="text"
              required
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="e.g. Aarav Sharma"
              className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0B1120] px-3 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="hotel-guest-phone" className="mb-1 block text-xs text-slate-400">
              10-Digit Mobile *
            </label>
            <input
              id="hotel-guest-phone"
              type="tel"
              inputMode="numeric"
              required
              maxLength={10}
              value={guestPhone}
              onChange={(e) => setGuestPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder="9876543210"
              className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0B1120] px-3 text-sm text-slate-100 focus:border-amber-400 focus:outline-none tabular-nums"
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0B1120]/75 p-3.5 text-xs tabular-nums">
          <div className="flex items-center justify-between text-slate-300">
            <span>
              {isHall
                ? `${activeSlot === '8H_HALL' ? '8h' : '4h'} Waiting Hall (${ticketClass}) × ${guests} pax`
                : activeSlot === '12H_SLOT'
                ? `12-Hour Slot × ${rooms} bed${rooms > 1 ? 's' : ''}`
                : activeSlot === '24H_SLOT'
                ? `24-Hour Slot × ${rooms} bed${rooms > 1 ? 's' : ''}`
                : nights > 0
                ? `${nights} night${nights > 1 ? 's' : ''} × ${rooms} ${
                    isDorm ? 'bed' : 'room'
                  }${rooms > 1 ? 's' : ''}`
                : 'Select valid check-in & check-out dates'}
            </span>
            <span className="text-base font-extrabold text-amber-300">
              {isHall && estimatedTotal === 0
                ? 'FREE (PNR Verified)'
                : estimatedTotal > 0
                ? `₹${estimatedTotal.toLocaleString('en-IN')}`
                : '--'}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Simulated booking request — no payment is charged in this version.
          </p>
        </div>

        {submitError && (
          <p className="text-xs font-semibold text-rose-400" role="alert">
            {submitError}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting || (activeSlot === 'NIGHT' && nights < 1)}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 text-sm font-extrabold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
        >
          <CheckCircle2 className="h-4 w-4" />
          {submitting
            ? 'Submitting Request...'
            : isHall
            ? 'Confirm Waiting Hall Entry Pass (PNR)'
            : isDorm
            ? 'Book Train Dormitory (Demo)'
            : 'Submit Booking Request (Demo)'}
        </button>
      </form>
    </section>
  );
}
