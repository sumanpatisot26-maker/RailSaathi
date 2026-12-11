import { useState } from 'react';
import { BedDouble, Check, Copy, MapPin, Phone, Star, TrainFront } from 'lucide-react';

export function HotelCard({ hotel, isSelected, onSelect }) {
  const [copied, setCopied] = useState(false);
  const isDorm = hotel.stayType === 'DORMITORY';
  const isHall = hotel.stayType === 'WAITING_HALL';

  async function handleCopyPhone() {
    if (!hotel.phone) return;
    try {
      await navigator.clipboard.writeText(hotel.phone);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked in restricted contexts
    }
  }

  return (
    <article
      className={`rounded-2xl border p-4 sm:p-5 transition ${
        isSelected
          ? 'border-amber-400 bg-[#18223C]'
          : 'border-slate-800 bg-[#131C31]'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-slate-50 sm:text-lg">
              {hotel.name}
            </h3>
            {isDorm ? (
              <span className="inline-flex items-center gap-1 rounded-md border border-sky-500/40 bg-sky-500/15 px-2 py-0.5 text-[11px] font-bold text-sky-300">
                <TrainFront className="h-3 w-3" />
                Train Dormitory
              </span>
            ) : isHall ? (
              <span
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold ${
                  hotel.hallClass === 'AC'
                    ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                    : 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                }`}
              >
                <TrainFront className="h-3 w-3" />
                {hotel.hallClass === 'AC' ? 'AC Waiting Hall (PNR)' : 'Sleeper Waiting Hall (PNR)'}
              </span>
            ) : (
              hotel.tag && (
                <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                  {hotel.tag}
                </span>
              )
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            {hotel.area} · {hotel.roomType}
          </p>
        </div>

        <div className="flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-300 tabular-nums">
          <Star className="h-3.5 w-3.5 fill-emerald-300" />
          <span>{hotel.rating}</span>
          <span className="font-normal text-emerald-200/75">({hotel.reviewCount})</span>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2 text-xs text-sky-300 tabular-nums">
        <MapPin className="h-3.5 w-3.5 shrink-0" />
        <span>
          <strong>{hotel.distanceKm} km</strong> from {hotel.stationCode} ·{' '}
          <span className="text-slate-300">{hotel.distanceNote}</span>
        </span>
      </div>

      {hotel.phone && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-[#0B1120]/70 px-3 py-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold text-amber-300 tabular-nums">
            <Phone className="h-3.5 w-3.5" />
            {hotel.phone}
          </span>
          <div className="ml-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopyPhone}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-semibold text-slate-200 hover:border-slate-500"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-emerald-400" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Copy
                </>
              )}
            </button>
            <a
              href={`tel:${hotel.phone}`}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-1 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/30"
            >
              <Phone className="h-3 w-3" />
              Call
            </a>
          </div>
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-1.5">
        {hotel.amenities.map((amenity) => (
          <span
            key={amenity}
            className="rounded-lg border border-slate-700/80 bg-[#0B1120]/70 px-2.5 py-1 text-[11px] font-medium text-slate-300"
          >
            {amenity}
          </span>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3.5">
        <div className="tabular-nums">
          {isHall ? (
            hotel.hallClass === 'AC' ? (
              <>
                <span className="text-base font-extrabold text-emerald-300">
                  Free w/ AC PNR
                </span>
                <span className="mx-1.5 text-slate-600">·</span>
                <span className="text-xs text-cyan-200">₹50/pax for SL</span>
              </>
            ) : (
              <span className="text-base font-extrabold text-emerald-300">
                Free Entry w/ PNR
              </span>
            )
          ) : isDorm && hotel.slotPrice12h ? (
            <>
              <span className="text-lg font-extrabold text-slate-50">
                ₹{hotel.slotPrice12h}
              </span>
              <span className="text-xs text-slate-400"> / 12h</span>
              <span className="mx-1.5 text-slate-600">·</span>
              <span className="text-base font-bold text-amber-300">
                ₹{hotel.pricePerNight}
              </span>
              <span className="text-xs text-slate-400"> / 24h bed</span>
            </>
          ) : (
            <>
              <span className="text-xl font-extrabold text-slate-50">
                ₹{hotel.pricePerNight.toLocaleString('en-IN')}
              </span>
              <span className="text-xs text-slate-400"> / night</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelect(hotel)}
          className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm font-bold transition ${
            isSelected
              ? 'bg-amber-400 text-slate-950'
              : isHall
              ? 'bg-cyan-400 text-slate-950 hover:bg-cyan-300'
              : isDorm
              ? 'bg-sky-500 text-slate-950 hover:bg-sky-400'
              : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
          }`}
        >
          <BedDouble className="h-4 w-4" />
          {isSelected
            ? 'Selected Below'
            : isHall
            ? 'Book Hall Pass (PNR)'
            : isDorm
            ? 'Book Dormitory Bed'
            : 'Request Booking'}
        </button>
      </div>
    </article>
  );
}
