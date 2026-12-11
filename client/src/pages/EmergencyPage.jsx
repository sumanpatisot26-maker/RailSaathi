import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  Flame,
  HeartPulse,
  MapPin,
  Phone,
  PhoneCall,
  ShieldAlert,
  Siren,
} from 'lucide-react';
import { apiRequest } from '../api/apiClient';
import { DemoBadge } from '../components/ui/DemoBadge';
import { EmptyState, ErrorState, LoadingCard } from '../components/ui/StateViews';

const FALLBACK_HELPLINES = [
  {
    id: 'nat-112',
    number: '112',
    title: 'National Emergency (ERSS)',
    description: 'Police, Fire & Ambulance across India',
  },
  {
    id: 'nat-139',
    number: '139',
    title: 'RailMadad Railway Helpline',
    description: 'Onboard medical aid, security & passenger assistance',
  },
  {
    id: 'nat-108',
    number: '108',
    title: 'Emergency Ambulance',
    description: 'Medical trauma & ambulance dispatch',
  },
];

const CATEGORY_TABS = [
  { id: 'ALL', label: 'All Centers' },
  { id: 'MEDICAL', label: 'Medical' },
  { id: 'POLICE', label: 'Police / RPF' },
  { id: 'FIRE', label: 'Fire & Rescue' },
  { id: 'STATION_BOOTH', label: 'Station Booth' },
];

function getCategoryIcon(category) {
  if (category === 'MEDICAL') return HeartPulse;
  if (category === 'FIRE') return Flame;
  if (category === 'POLICE') return ShieldAlert;
  return Siren;
}

function getCategoryColors(category) {
  if (category === 'MEDICAL') {
    return 'border-rose-500/35 bg-rose-500/15 text-rose-300';
  }
  if (category === 'FIRE') {
    return 'border-amber-500/35 bg-amber-500/15 text-amber-300';
  }
  if (category === 'POLICE') {
    return 'border-sky-500/35 bg-sky-500/15 text-sky-300';
  }
  return 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300';
}

export function EmergencyPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStation = (searchParams.get('station') || '').toUpperCase();
  const trainNumberParam = searchParams.get('trainNumber') || '';

  const [stations, setStations] = useState([]);
  const [stationCode, setStationCode] = useState(initialStation);
  const [category, setCategory] = useState('ALL');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copiedId, setCopiedId] = useState('');

  const loadStations = useCallback(async () => {
    try {
      const res = await apiRequest('/api/emergency/stations');
      setStations(res.stations || []);
    } catch {
      // Helplines fallback already available offline
    }
  }, []);

  const loadCenters = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ category });
      if (stationCode) qs.set('station', stationCode);
      else if (trainNumberParam) qs.set('trainNumber', trainNumberParam);

      const res = await apiRequest(`/api/emergency/centers?${qs.toString()}`);
      setData(res);
      if (!stationCode && res.station?.code) {
        setStationCode(res.station.code);
      }
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [stationCode, trainNumberParam, category]);

  useEffect(() => {
    loadStations();
  }, [loadStations]);

  useEffect(() => {
    loadCenters();
  }, [loadCenters]);

  function handleSelectStation(code) {
    setStationCode(code);
    const next = { station: code };
    if (trainNumberParam) next.trainNumber = trainNumberParam;
    setSearchParams(next);
  }

  async function handleCopyPhone(id, phone) {
    try {
      await navigator.clipboard.writeText(phone);
      setCopiedId(id);
      setTimeout(() => setCopiedId(''), 1800);
    } catch {
      // Clipboard blocked in restricted contexts
    }
  }

  const helplines = data?.helplines || FALLBACK_HELPLINES;
  const centers = data?.centers || [];
  const trainContext = data?.trainContext;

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
        <DemoBadge label="Demo data (Station centers)" />
      </div>

      <section className="rounded-2xl border border-rose-500/40 bg-rose-950/25 p-4 sm:p-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/20 text-rose-300">
            <Siren className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-50 sm:text-xl">
              Emergency &amp; Nearby Help Centers
            </h1>
            <p className="text-xs text-rose-200/80">
              National India helplines (always available) + nearby station emergency
              contacts
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
          {helplines.map((line) => (
            <a
              key={line.id}
              href={`tel:${line.number}`}
              className="flex min-h-[64px] items-center justify-between gap-3 rounded-xl border border-rose-500/35 bg-[#0B1120]/85 px-3.5 py-2.5 transition hover:border-rose-400"
            >
              <div className="min-w-0">
                <p className="text-xs font-bold text-rose-300">{line.title}</p>
                <p className="mt-0.5 truncate text-[11px] text-slate-400">
                  {line.description}
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-rose-500 px-3 py-1.5 text-sm font-extrabold text-white tabular-nums">
                <PhoneCall className="h-3.5 w-3.5" />
                {line.number}
              </span>
            </a>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-800 bg-[#131C31] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-100">
              <MapPin className="h-4 w-4 text-amber-400" />
              Select Nearest Station
            </h2>
            {trainContext && (
              <p className="mt-0.5 text-xs text-sky-300">
                Train {trainContext.trainNumber}: Prev{' '}
                <button
                  type="button"
                  onClick={() =>
                    handleSelectStation(trainContext.previousStation.code)
                  }
                  className="font-bold underline hover:text-amber-300"
                >
                  {trainContext.previousStation.code}
                </button>{' '}
                · Next{' '}
                <button
                  type="button"
                  onClick={() => handleSelectStation(trainContext.nextStation.code)}
                  className="font-bold underline hover:text-amber-300"
                >
                  {trainContext.nextStation.code}
                </button>
              </p>
            )}
          </div>
          {data?.station && (
            <span className="rounded-lg bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-300">
              Showing: {data.station.name} ({data.station.code})
            </span>
          )}
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {stations.map((st) => (
            <button
              key={st.code}
              type="button"
              onClick={() => handleSelectStation(st.code)}
              className={`shrink-0 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                (stationCode || data?.station?.code) === st.code
                  ? 'border-amber-400 bg-amber-500 text-slate-950'
                  : 'border-slate-700 bg-[#0B1120] text-slate-200 hover:border-slate-500'
              }`}
            >
              {st.name} ({st.code})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 border-t border-slate-800 pt-3">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`min-h-[36px] rounded-full border px-3 py-1 text-xs font-bold transition ${
                category === tab.id
                  ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                  : 'border-slate-700 bg-[#0B1120] text-slate-300 hover:border-slate-500'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {loading && <LoadingCard lines={4} />}

      {!loading && error && (
        <ErrorState code={error.code} message={error.message} onRetry={loadCenters} />
      )}

      {!loading && !error && centers.length === 0 && (
        <EmptyState
          icon={Siren}
          title="No centers in this category"
          description="Try switching to All Centers or picking a nearby major junction station."
          action={
            <button
              type="button"
              onClick={() => setCategory('ALL')}
              className="min-h-[44px] rounded-xl bg-amber-500/15 px-4 py-2 text-sm font-semibold text-amber-300"
            >
              Show All Centers
            </button>
          }
        />
      )}

      {!loading && !error && centers.length > 0 && (
        <div className="grid gap-3 md:grid-cols-2">
          {centers.map((center) => {
            const Icon = getCategoryIcon(center.category);
            const catStyle = getCategoryColors(center.category);
            const isCopied = copiedId === center.id;

            return (
              <article
                key={center.id}
                className="rounded-2xl border border-slate-800 bg-[#131C31] p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${catStyle}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-slate-50">
                          {center.name}
                        </h3>
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${catStyle}`}
                        >
                          {center.categoryLabel}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-300">{center.address}</p>
                      <p className="mt-1 text-xs text-slate-400 tabular-nums">
                        <strong>{center.distanceKm} km</strong> from {center.stationCode}{' '}
                        · {center.available}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-800 pt-3">
                  <span className="text-sm font-extrabold tracking-wide text-amber-300 tabular-nums">
                    {center.phone}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyPhone(center.id, center.phone)}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0B1120] px-3.5 text-xs font-bold text-slate-200 hover:border-slate-500"
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy
                        </>
                      )}
                    </button>
                    <a
                      href={`tel:${center.phone}`}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-emerald-500 px-4 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      Call
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
