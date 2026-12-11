import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Armchair,
  ArrowRight,
  BedDouble,
  Bookmark,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Map as MapIcon,
  Navigation,
  RefreshCw,
  Siren,
  TrainFront,
  UtensilsCrossed,
} from 'lucide-react';
import { apiRequest } from '../../api/apiClient';
import { useAuth } from '../../context/AuthContext';
import { DemoBadge } from '../ui/DemoBadge';
import { StatusPill } from '../ui/StatusPill';

function formatDate(isoDate) {
  try {
    return new Date(`${isoDate}T00:00:00`).toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return isoDate;
  }
}

export function PnrDetailsCard({ pnrData, onRefresh, refreshing }) {
  const { isAuthenticated } = useAuth();
  const [savingTrip, setSavingTrip] = useState(false);
  const [tripSaved, setTripSaved] = useState(false);
  const [saveError, setSaveError] = useState('');

  const {
    pnr,
    trainNumber,
    trainName,
    journeyDate,
    travelClass,
    classLabel,
    boardingStation,
    destinationStation,
    chartStatus,
    chartPrepared,
    passengers = [],
    dataLabel,
    checkedAt,
  } = pnrData;

  const firstAssigned = passengers.find(
    (p) => p.coach && p.coach !== '--' && p.berthNumber
  );

  async function handleSaveTrip() {
    setSavingTrip(true);
    setSaveError('');
    try {
      await apiRequest('/api/auth/trips', {
        method: 'POST',
        body: JSON.stringify({ pnr }),
      });
      setTripSaved(true);
    } catch (err) {
      setSaveError(err.message || 'Could not save trip.');
    } finally {
      setSavingTrip(false);
    }
  }

  return (
    <section className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
      <div className="rounded-2xl border border-slate-800 bg-[#131C31] p-5 shadow-lg shadow-black/20">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              PNR Number
            </p>
            <p className="mt-0.5 text-2xl font-bold tracking-wider text-amber-400 tabular-nums">
              {pnr}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <DemoBadge label={dataLabel || 'Demo data'} />
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={refreshing}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 border-t border-slate-800 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/15 px-2.5 py-1 text-sm font-bold text-amber-300 tabular-nums">
              <TrainFront className="h-4 w-4" />
              {trainNumber}
            </span>
            <h2 className="text-lg font-bold text-slate-50">{trainName}</h2>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-slate-400" />
              {formatDate(journeyDate)}
            </span>
            <span className="rounded-md bg-slate-800 px-2 py-0.5 text-xs font-semibold text-slate-200">
              {classLabel}
            </span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-xl border border-slate-800/90 bg-[#0B1120]/70 p-4">
          <div>
            <p className="text-xs font-medium text-slate-400">Boarding</p>
            <p className="mt-0.5 text-xl font-bold text-slate-50">{boardingStation.code}</p>
            <p className="text-sm text-slate-300">{boardingStation.name}</p>
            <p className="mt-1 text-xs font-semibold text-amber-300 tabular-nums">
              Dep {boardingStation.departureTime} · PF {boardingStation.platform}
            </p>
          </div>

          <div className="flex flex-col items-center text-slate-500">
            <ArrowRight className="h-5 w-5 text-amber-400" />
          </div>

          <div className="text-right">
            <p className="text-xs font-medium text-slate-400">Destination</p>
            <p className="mt-0.5 text-xl font-bold text-slate-50">{destinationStation.code}</p>
            <p className="text-sm text-slate-300">{destinationStation.name}</p>
            <p className="mt-1 text-xs font-semibold text-sky-300 tabular-nums">
              Arr {destinationStation.arrivalTime} · PF {destinationStation.platform}
            </p>
          </div>
        </div>

        <div
          className={`mt-4 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-semibold ${
            chartPrepared
              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
              : 'border-amber-500/30 bg-amber-500/10 text-amber-200'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            {chartPrepared ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <Clock className="h-4 w-4 shrink-0" />
            )}
            {chartStatus}
          </span>
          {checkedAt && (
            <span className="text-xs font-normal text-slate-400 tabular-nums">
              Checked {new Date(checkedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-2.5">
          <Link
            to={`/tracking/${trainNumber}`}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-sky-500/15 border border-sky-500/35 px-4 py-2 text-sm font-bold text-sky-300 hover:bg-sky-500/25"
          >
            <Navigation className="h-4 w-4" />
            Track Live Train ({trainNumber})
          </Link>
          <Link
            to={`/map/${trainNumber}`}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-amber-500/15 border border-amber-500/35 px-4 py-2 text-sm font-bold text-amber-300 hover:bg-amber-500/25"
          >
            <MapIcon className="h-4 w-4" />
            Route Map
          </Link>
          {firstAssigned && (
            <Link
              to={`/seats?class=${encodeURIComponent(
                travelClass
              )}&coach=${encodeURIComponent(
                firstAssigned.coach
              )}&berth=${encodeURIComponent(firstAssigned.berthNumber)}`}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-500/15 border border-emerald-500/35 px-4 py-2 text-sm font-bold text-emerald-300 hover:bg-emerald-500/25"
            >
              <Armchair className="h-4 w-4" />
              Seat View ({firstAssigned.coach}/{firstAssigned.berthNumber})
            </Link>
          )}
          <Link
            to={`/food?trainNumber=${encodeURIComponent(
              trainNumber
            )}&pnr=${encodeURIComponent(pnr)}${
              firstAssigned
                ? `&coach=${encodeURIComponent(
                    firstAssigned.coach
                  )}&seat=${encodeURIComponent(firstAssigned.berthNumber)}`
                : ''
            }`}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            <UtensilsCrossed className="h-4 w-4" />
            Order Food
          </Link>
          <Link
            to={`/hotels?station=${encodeURIComponent(
              destinationStation.code
            )}&checkIn=${encodeURIComponent(journeyDate)}`}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-bold text-slate-100 hover:bg-slate-700"
          >
            <BedDouble className="h-4 w-4" />
            Hotels at {destinationStation.code}
          </Link>
          <Link
            to={`/explore?station=${encodeURIComponent(destinationStation.code)}`}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-2 text-sm font-bold text-amber-300 hover:bg-amber-500/20"
          >
            <Compass className="h-4 w-4" />
            Local Guide ({destinationStation.code})
          </Link>
          <Link
            to={`/emergency?station=${encodeURIComponent(
              boardingStation.code
            )}&trainNumber=${encodeURIComponent(trainNumber)}`}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/15 px-4 py-2 text-sm font-bold text-rose-300 hover:bg-rose-500/25"
          >
            <Siren className="h-4 w-4" />
            Emergency ({boardingStation.code})
          </Link>
          {isAuthenticated ? (
            <button
              type="button"
              onClick={handleSaveTrip}
              disabled={savingTrip || tripSaved}
              className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold transition ${
                tripSaved
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-slate-700 bg-slate-800 text-slate-100 hover:border-amber-400'
              }`}
            >
              <Bookmark className="h-4 w-4" />
              {tripSaved ? 'Saved to Account' : savingTrip ? 'Saving...' : 'Save Trip'}
            </button>
          ) : (
            <Link
              to="/account"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-bold text-slate-200 hover:border-amber-400"
            >
              <Bookmark className="h-4 w-4" />
              Log in to Save
            </Link>
          )}
        </div>
        {saveError && (
          <p className="mt-2 text-xs font-semibold text-rose-400" role="alert">
            {saveError}
          </p>
        )}
      </div>

      <div className="rounded-2xl border border-slate-800 bg-[#131C31] p-5 lg:sticky lg:top-6">
        <h3 className="text-base font-bold text-slate-100">
          Passenger &amp; Berth Status ({passengers.length})
        </h3>
        <div className="mt-3 space-y-3">
          {passengers.map((pax) => (
            <div
              key={pax.number}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#0B1120]/70 p-3.5"
            >
              <div>
                <p className="text-sm font-bold text-slate-100">Passenger {pax.number}</p>
                <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
                  Booking: <span className="text-slate-200">{pax.bookingStatus}</span>
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-sm font-bold text-slate-100 tabular-nums">
                    {pax.coach && pax.coach !== '--'
                      ? `${pax.coach} · ${pax.berthNumber}`
                      : 'Coach Pending'}
                  </p>
                  <p className="text-xs text-slate-400">
                    {pax.berthType ? `${pax.berthType} (${pax.berthTypeLabel})` : pax.berthTypeLabel}
                  </p>
                </div>
                <StatusPill status={pax.currentStatus} category={pax.statusCategory} />
                {pax.coach && pax.coach !== '--' && pax.berthNumber && (
                  <Link
                    to={`/seats?class=${encodeURIComponent(
                      travelClass
                    )}&coach=${encodeURIComponent(pax.coach)}&berth=${encodeURIComponent(
                      pax.berthNumber
                    )}`}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-xs font-bold text-amber-300 hover:bg-amber-500/20"
                  >
                    <Armchair className="h-3.5 w-3.5" />
                    View
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
