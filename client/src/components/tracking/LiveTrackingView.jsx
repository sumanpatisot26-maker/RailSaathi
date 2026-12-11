import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Compass,
  Gauge,
  Map as MapIcon,
  MapPin,
  Navigation,
  RefreshCw,
  Siren,
  TrainFront,
  UtensilsCrossed,
} from 'lucide-react';
import { DemoBadge } from '../ui/DemoBadge';

function formatDelayBadge(delayMinutes) {
  if (!delayMinutes || delayMinutes <= 0) {
    return {
      text: 'On Time',
      classes: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
    };
  }
  if (delayMinutes <= 15) {
    return {
      text: `Delayed ${delayMinutes} min`,
      classes: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
    };
  }
  return {
    text: `Delayed ${delayMinutes} min`,
    classes: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  };
}

export function LiveTrackingView({ tracking, onRefresh, refreshing }) {
  const {
    trainNumber,
    trainName,
    runDate,
    delayMinutes,
    currentLocation,
    distanceCoveredKm,
    totalDistanceKm,
    averageSpeedKmph,
    previousStation,
    nextStation,
    stations = [],
    dataLabel,
    updatedAt,
  } = tracking;

  const progressPct =
    totalDistanceKm > 0
      ? Math.min(100, Math.max(0, Math.round((distanceCoveredKm / totalDistanceKm) * 100)))
      : 0;
  const delayBadge = formatDelayBadge(delayMinutes);
  const nextStationCode = nextStation?.code;

  return (
    <section className="grid gap-5 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
      <div className="rounded-2xl border border-slate-800 bg-[#131C31] p-5 shadow-lg shadow-black/25 lg:sticky lg:top-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/15 px-2.5 py-1 text-sm font-bold text-amber-300 tabular-nums">
                <TrainFront className="h-4 w-4" />
                {trainNumber}
              </span>
              <span
                className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-bold tabular-nums ${delayBadge.classes}`}
              >
                {delayBadge.text}
              </span>
            </div>
            <h2 className="mt-2 text-lg font-bold text-slate-50 sm:text-xl">
              {trainName}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
              Run Date: {runDate} · Avg {averageSpeedKmph} km/h
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <DemoBadge label={dataLabel || 'Demo data'} />
            <Link
              to={`/map/${trainNumber}`}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-300 hover:bg-amber-500/25"
            >
              <MapIcon className="h-3.5 w-3.5" />
              View Map
            </Link>
            <Link
              to={`/food?trainNumber=${encodeURIComponent(trainNumber)}`}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
            >
              <UtensilsCrossed className="h-3.5 w-3.5" />
              Order Food
            </Link>
            <Link
              to={`/explore?trainNumber=${encodeURIComponent(trainNumber)}`}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-300 hover:bg-amber-500/20"
            >
              <Compass className="h-3.5 w-3.5" />
              Local Guide
            </Link>
            <Link
              to={`/emergency?trainNumber=${encodeURIComponent(trainNumber)}`}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-500/25"
            >
              <Siren className="h-3.5 w-3.5" />
              Emergency
            </Link>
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

        <div className="mt-4 rounded-xl border border-sky-500/30 bg-sky-500/10 p-4">
          <div className="flex items-start gap-3">
            <Navigation className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                Current Location
              </p>
              <p className="mt-1 text-base font-semibold text-slate-50">
                {currentLocation}
              </p>
            </div>
          </div>

          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between text-xs text-slate-300 tabular-nums">
              <span>{distanceCoveredKm} km covered</span>
              <span>
                {progressPct}% of {totalDistanceKm} km
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900/90">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-sky-400 transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-[#0B1120]/75 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Previous Station
            </p>
            <p className="mt-1 text-base font-bold text-slate-100">
              {previousStation.name}{' '}
              <span className="text-sm font-semibold text-slate-400">
                ({previousStation.code})
              </span>
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 tabular-nums">
              <span>
                Departed:{' '}
                <strong className="text-slate-100">{previousStation.departedAt}</strong>{' '}
                <span className="text-slate-500">
                  (Sch {previousStation.scheduledDeparture})
                </span>
              </span>
              <span className="rounded bg-slate-800 px-2 py-0.5 font-semibold text-slate-200">
                PF {previousStation.platform}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-amber-500/35 bg-amber-500/5 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              Next Station · Expected Arrival
            </p>
            <p className="mt-1 text-base font-bold text-slate-50">
              {nextStation.name}{' '}
              <span className="text-sm font-semibold text-amber-300">
                ({nextStation.code})
              </span>
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 tabular-nums">
              <span>
                ETA:{' '}
                <strong className="text-base text-amber-300">
                  {nextStation.expectedArrival}
                </strong>{' '}
                <span className="text-slate-400">
                  (Sch {nextStation.scheduledArrival})
                </span>
              </span>
              <span className="rounded bg-slate-800 px-2 py-0.5 font-semibold text-slate-200">
                {nextStation.distanceRemainingKm} km · PF {nextStation.platform}
              </span>
            </div>
          </div>
        </div>

        {updatedAt && (
          <p className="mt-3 flex items-center justify-end gap-1.5 text-xs text-slate-400 tabular-nums">
            <Gauge className="h-3.5 w-3.5" />
            Updated{' '}
            {new Date(updatedAt).toLocaleTimeString('en-IN', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
        )}
      </div>

      <div className="rounded-2xl border border-slate-800 bg-[#131C31] p-5">
        <h3 className="text-base font-bold text-slate-100">
          Station-by-Station Timeline ({stations.length} stops)
        </h3>

        <ol className="mt-4 space-y-0">
          {stations.map((station, index) => {
            const isDeparted = station.status === 'DEPARTED';
            const isNext = station.code === nextStationCode;
            const isLast = index === stations.length - 1;

            return (
              <li key={station.code} className="relative flex gap-3.5 pb-5 last:pb-0">
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className={`absolute left-[13px] top-7 bottom-0 w-0.5 ${
                      isDeparted ? 'bg-emerald-500/50' : 'bg-slate-700'
                    }`}
                  />
                )}

                <div className="relative z-10 mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border bg-[#0B1120]">
                  {isDeparted ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  ) : isNext ? (
                    <MapPin className="h-4 w-4 text-amber-400" />
                  ) : (
                    <Clock className="h-3.5 w-3.5 text-slate-500" />
                  )}
                </div>

                <div
                  className={`flex-1 rounded-xl border p-3.5 ${
                    isNext
                      ? 'border-amber-500/45 bg-amber-500/10'
                      : isDeparted
                      ? 'border-slate-800/80 bg-[#0B1120]/45'
                      : 'border-slate-800 bg-[#0B1120]/75'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-100">{station.name}</span>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-xs font-semibold text-slate-300">
                        {station.code}
                      </span>
                      {isNext && (
                        <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-bold text-slate-950">
                          NEXT STOP
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-medium text-slate-400 tabular-nums">
                      Day {station.day} · {station.distanceKm} km · PF {station.platform}
                    </span>
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs tabular-nums sm:grid-cols-3">
                    <div>
                      <span className="block text-slate-400">
                        {isDeparted ? 'Arrived' : 'Exp. Arrival'}
                      </span>
                      <span className="font-semibold text-slate-100">
                        {station.actualOrExpectedArrival}
                      </span>
                      {station.scheduledArrival !== '--' &&
                        station.scheduledArrival !== station.actualOrExpectedArrival && (
                          <span className="ml-1 text-slate-500 line-through">
                            {station.scheduledArrival}
                          </span>
                        )}
                    </div>

                    <div>
                      <span className="block text-slate-400">
                        {isDeparted ? 'Departed' : 'Exp. Departure'}
                      </span>
                      <span className="font-semibold text-slate-100">
                        {station.actualOrExpectedDeparture}
                      </span>
                      {station.scheduledDeparture !== '--' &&
                        station.scheduledDeparture !== station.actualOrExpectedDeparture && (
                          <span className="ml-1 text-slate-500 line-through">
                            {station.scheduledDeparture}
                          </span>
                        )}
                    </div>

                    <div className="col-span-2 sm:col-span-1 sm:text-right">
                      <span className="block text-slate-400">Status</span>
                      <span
                        className={`font-semibold ${
                          station.delayMinutes > 0
                            ? 'text-amber-300'
                            : 'text-emerald-300'
                        }`}
                      >
                        {station.delayMinutes > 0
                          ? `+${station.delayMinutes}m late`
                          : 'On time'}
                        {station.haltMinutes > 0 ? ` · ${station.haltMinutes}m halt` : ''}
                      </span>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
