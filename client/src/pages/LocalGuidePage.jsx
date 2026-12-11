import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Compass,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Navigation,
  Search,
  Shirt,
  ShoppingBag,
  Square,
  TrainFront,
  UtensilsCrossed,
  Volume2,
} from 'lucide-react';
import { apiRequest } from '../api/apiClient';
import { DemoBadge } from '../components/ui/DemoBadge';
import { HighlightCarousel } from '../components/ui/HighlightCarousel';
import { TrainVoiceOverBar } from '../components/ui/TrainVoiceOverBar';
import { EmptyState, ErrorState, LoadingCard } from '../components/ui/StateViews';
import { useDeviceLocation } from '../context/LocationContext';
import { useTrainVoiceOver } from '../hooks/useTrainVoiceOver';

const CATEGORY_TABS = [
  { id: 'ALL', label: 'All Specialties' },
  { id: 'FOOD', label: 'Famous Food' },
  { id: 'CLOTHES', label: 'Famous Clothes' },
  { id: 'PRODUCTS', label: 'Local Products' },
];

export function LocalGuidePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const voice = useTrainVoiceOver();
  const initialStation = (searchParams.get('station') || '').toUpperCase();
  const initialQuery = searchParams.get('q') || '';
  const trainNumberParam = searchParams.get('trainNumber') || '';

  const [cities, setCities] = useState([]);
  const [locationInput, setLocationInput] = useState(initialQuery);
  const [activeQuery, setActiveQuery] = useState(initialQuery);
  const [stationCode, setStationCode] = useState(initialStation);
  const {
    locationEnabled,
    coords,
    locating,
    locationMessage,
    turnOnLocation,
    turnOffLocation,
  } = useDeviceLocation();
  const [localOverride, setLocalOverride] = useState(false);

  const usingGps = Boolean(locationEnabled && coords && !localOverride);

  const [category, setCategory] = useState('ALL');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadCities = useCallback(async () => {
    try {
      const res = await apiRequest('/api/local-guide/cities');
      setCities(res.cities || []);
    } catch {
      // Non-blocking city chips fetch
    }
  }, []);

  const loadGuide = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (usingGps) {
        qs.set('lat', String(coords.lat));
        qs.set('lng', String(coords.lng));
      } else if (activeQuery) {
        qs.set('q', activeQuery);
      } else if (stationCode) {
        qs.set('station', stationCode);
      } else if (trainNumberParam) {
        qs.set('trainNumber', trainNumberParam);
      }

      const res = await apiRequest(`/api/local-guide?${qs.toString()}`);
      setData(res);
      if (!activeQuery && !stationCode && res.guide?.stationCode) {
        setStationCode(res.guide.stationCode);
      }
    } catch (err) {
      setData(null);
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [usingGps, coords, activeQuery, stationCode, trainNumberParam]);

  useEffect(() => {
    loadCities();
  }, [loadCities]);

  useEffect(() => {
    const qParam = searchParams.get('q') || '';
    const stParam = (searchParams.get('station') || '').toUpperCase();
    if (qParam) {
      setLocalOverride(true);
      setActiveQuery(qParam);
      setLocationInput(qParam);
      setStationCode('');
    } else if (stParam) {
      setLocalOverride(true);
      setActiveQuery('');
      setLocationInput('');
      setStationCode(stParam);
    }
  }, [searchParams]);

  useEffect(() => {
    loadGuide();
  }, [loadGuide]);

  function handleLocationSearch(e) {
    e.preventDefault();
    const cleaned = locationInput.trim();
    if (!cleaned) return;
    setLocalOverride(true);
    setStationCode('');
    setActiveQuery(cleaned);
    setSearchParams({ q: cleaned });
  }

  function handleToggleLocation() {
    if (usingGps) {
      turnOffLocation();
      setLocalOverride(false);
      return;
    }
    setLocalOverride(false);
    setActiveQuery('');
    setLocationInput('');
    setStationCode('');
    turnOnLocation();
  }

  function handleSelectCity(code) {
    setLocalOverride(true);
    setActiveQuery('');
    setLocationInput('');
    setStationCode(code);
    setSearchParams({ station: code });
  }

  const guide = data?.guide;
  const trains = data?.trains || [];
  const trainsTotalCount = data?.trainsTotalCount ?? trains.length;
  const showFood = category === 'ALL' || category === 'FOOD';
  const showClothes = category === 'ALL' || category === 'CLOTHES';
  const showProducts = category === 'ALL' || category === 'PRODUCTS';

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

      <HighlightCarousel compact />

      <section className="glass-colorful rounded-2xl border border-indigo-400/30 p-4 sm:p-5 space-y-4 shadow-lg shadow-indigo-950/35">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-extrabold text-gradient-aurora sm:text-2xl">
              <Compass className="h-5 w-5 text-amber-300" />
              Location Trains &amp; Local Specialties
            </h1>
            <p className="mt-1 text-sm text-cyan-100/90">
              Enter any Indian city, station, or state (or turn on GPS) to see{' '}
              <strong className="text-amber-200">all trains</strong> and listen with AI Voice-Over in all languages.
            </p>
          </div>

          <button
            type="button"
            onClick={handleToggleLocation}
            disabled={locating}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-extrabold transition ${
              usingGps
                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                : 'border-amber-400 bg-amber-500 text-slate-950 hover:bg-amber-400'
            }`}
          >
            <LocateFixed className={`h-4 w-4 ${locating ? 'animate-spin' : ''}`} />
            {locating
              ? 'Detecting Location...'
              : usingGps
              ? 'Location On (Tap to Turn Off)'
              : 'Turn On Location'}
          </button>
        </div>

        <form onSubmit={handleLocationSearch} className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={locationInput}
              onChange={(e) => setLocationInput(e.target.value)}
              placeholder="Enter location name (e.g. Andhra Pradesh, Vijayawada, Tirupati, Puri, Pune, Odisha)"
              aria-label="Enter location name"
              className="min-h-[48px] w-full rounded-xl border border-slate-700 bg-[#0B1120] pl-11 pr-4 text-sm font-semibold text-slate-50 placeholder:font-normal placeholder:text-slate-500 focus:border-amber-400 focus:outline-none sm:text-base"
            />
          </div>
          <button
            type="submit"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            <Search className="h-4 w-4" />
            Search Location
          </button>
        </form>

        {locationMessage && (
          <p className="rounded-xl border border-slate-700/80 bg-[#0B1120]/70 px-3.5 py-2 text-xs text-slate-200">
            {locationMessage}
          </p>
        )}

        <div>
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <MapPin className="h-3.5 w-3.5 text-amber-400" />
            Quick City / Station Picker
          </p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {cities.map((c) => {
              const active = !activeQuery && guide?.stationCode === c.stationCode;
              return (
                <button
                  key={c.stationCode}
                  type="button"
                  onClick={() => handleSelectCity(c.stationCode)}
                  className={`shrink-0 rounded-xl border px-3 py-2 text-left text-xs transition ${
                    active
                      ? 'border-amber-400 bg-amber-500 text-slate-950'
                      : 'border-slate-700 bg-[#0B1120] text-slate-200 hover:border-slate-500'
                  }`}
                >
                  <span className="block font-extrabold">
                    {c.city} ({c.stationCode})
                  </span>
                  <span
                    className={`block text-[10px] ${
                      active ? 'text-slate-900 font-semibold' : 'text-slate-400'
                    }`}
                  >
                    {c.state}
                  </span>
                </button>
              );
            })}
          </div>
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

      {loading && <LoadingCard lines={5} />}

      {!loading && error && (
        <ErrorState code={error.code} message={error.message} onRetry={loadGuide} />
      )}

      {!loading && !error && guide && (
        <div className="space-y-5">
          <div className="glass-colorful rounded-2xl border border-pink-400/35 p-4 sm:p-5 shadow-lg shadow-indigo-950/30">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-gradient-to-r from-amber-400/25 to-pink-500/25 px-2.5 py-1 text-xs font-extrabold text-amber-200 border border-amber-300/30">
                    {data.station?.code || guide.stationCode}
                  </span>
                  <h2 className="text-lg font-extrabold text-gradient-sunset sm:text-xl">
                    {data.station?.name || guide.city}, {data.station?.state || guide.state}
                  </h2>
                </div>
                <p className="mt-1 text-xs text-cyan-100/90 sm:text-sm">
                  {guide.tagline}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-cyan-400/45 bg-cyan-500/20 px-3 py-1 text-xs font-extrabold text-cyan-200 tabular-nums">
                  {trainsTotalCount} Train{trainsTotalCount === 1 ? '' : 's'} Found
                </span>
                {data.locationSource === 'gps' && data.distanceKm !== null && (
                  <span className="rounded-full border border-emerald-400/45 bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-200 tabular-nums">
                    {data.distanceKm} km from you
                  </span>
                )}
              </div>
            </div>
          </div>

          {data.stateFestivals?.length > 0 && (
            <div className="glass-colorful rounded-2xl border border-amber-400/40 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1 rounded-full bg-pink-500/20 border border-pink-400/40 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-pink-200">
                  Famous State Festival · {data.stateFestivals[0].discountPercent}% OFF
                </span>
                <p className="text-sm font-extrabold text-gradient-aurora">
                  {data.stateFestivals[0].festivalName} ({data.stateFestivals[0].season})
                </p>
                <p className="text-xs text-slate-300">
                  {data.stateFestivals[0].highlights} · Code:{' '}
                  <strong className="text-amber-300">{data.stateFestivals[0].couponCode}</strong>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  to={`/bus?promo=${encodeURIComponent(data.stateFestivals[0].couponCode)}`}
                  className="inline-flex min-h-[36px] items-center rounded-xl bg-gradient-to-r from-amber-300 via-pink-400 to-cyan-300 px-3 text-xs font-extrabold text-slate-950"
                >
                  Apply on Bus
                </Link>
                <Link
                  to="/festivals"
                  className="inline-flex min-h-[36px] items-center rounded-xl border border-indigo-400/40 bg-black/30 px-3 text-xs font-bold text-cyan-200 hover:bg-black/50"
                >
                  All State Festivals
                </Link>
              </div>
            </div>
          )}

          <section className="glass-colorful rounded-2xl border border-indigo-400/30 p-4 sm:p-5 space-y-3.5 shadow-lg shadow-indigo-950/30">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-base font-extrabold text-gradient-aurora">
                <TrainFront className="h-4 w-4 text-amber-300" />
                All Trains Serving {data.station?.name || guide.city} ({trainsTotalCount})
              </h3>
              <DemoBadge label="Demo data" />
            </div>

            {trains.length > 0 && (
              <TrainVoiceOverBar
                voice={voice}
                trains={trains}
                locationLabel={data.station?.name || guide.city}
              />
            )}

            {trains.length === 0 ? (
              <EmptyState
                icon={TrainFront}
                title="No trains listed for this stop yet"
                description="Try searching the nearby major junction or state name."
              />
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {trains.map((train) => {
                  const isThisSpeaking =
                    voice.speakingTrainNumber === train.trainNumber;
                  return (
                    <article
                      key={train.trainNumber}
                      className={`rounded-xl border p-3.5 space-y-2.5 transition ${
                        isThisSpeaking
                          ? 'border-cyan-400 bg-indigo-950/90 ring-2 ring-pink-400/70'
                          : 'border-indigo-400/25 bg-[#0e1033]/80 hover:border-cyan-400/45'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-gradient-to-r from-amber-500/25 to-pink-500/25 px-2 py-0.5 text-xs font-extrabold text-amber-200 tabular-nums">
                              {train.trainNumber}
                            </span>
                            <span className="rounded-md bg-cyan-500/15 px-2 py-0.5 text-[11px] font-semibold text-cyan-200">
                              {train.type}
                            </span>
                          </div>
                          <h4 className="mt-1 text-sm font-bold text-white">
                            {train.trainName}
                          </h4>
                        </div>
                        <span className="text-xs font-semibold text-pink-200/90 tabular-nums">
                          {train.duration}
                          {train.distanceKm ? ` · ${train.distanceKm} km` : ''}
                        </span>
                      </div>

                      <div className="rounded-lg border border-indigo-400/20 bg-black/25 px-3 py-2 text-xs tabular-nums">
                        <p className="font-semibold text-cyan-100">
                          {train.from.name} ({train.from.code}) {train.departureTime} →{' '}
                          {train.to.name} ({train.to.code}) {train.arrivalTime}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-300/85">
                          Classes: {(train.classes || []).join(', ')} · Runs:{' '}
                          {(train.runsOn || ['Daily']).join(', ')}
                        </p>
                        {train.viaStations?.length > 0 && (
                          <p className="mt-1 text-[11px] text-slate-300/80">
                            Via: {train.viaStations.map((v) => `${v.name} (${v.code})`).join(' · ')}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => voice.speakSingleTrain(train)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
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
                        <Link
                          to={`/tracking/${train.trainNumber}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-500/25"
                        >
                          <Navigation className="h-3 w-3" />
                          Track Live
                        </Link>
                        <Link
                          to={`/map/${train.trainNumber}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-400/45 bg-amber-500/15 px-2.5 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
                        >
                          <MapIcon className="h-3 w-3" />
                          Route Map
                        </Link>
                        <Link
                          to={`/food?trainNumber=${encodeURIComponent(train.trainNumber)}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
                        >
                          <UtensilsCrossed className="h-3 w-3" />
                          Order Food
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <div
            className={`grid gap-4 ${
              category === 'ALL' ? 'md:grid-cols-2 lg:grid-cols-3' : 'md:grid-cols-1'
            }`}
          >
            {showFood && (
              <div className="glass-colorful rounded-2xl border border-amber-400/30 p-4 sm:p-5">
                <h3 className="flex items-center gap-2 text-base font-extrabold text-gradient-sunset">
                  <UtensilsCrossed className="h-4 w-4 text-amber-300" />
                  Famous Local Food ({guide.foods.length})
                </h3>
                <ul className="mt-3 space-y-3">
                  {guide.foods.map((item) => (
                    <li
                      key={item.name}
                      className="rounded-xl border border-slate-800 bg-[#0B1120]/75 p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-bold text-slate-100">{item.name}</p>
                        {item.approxPrice && (
                          <span className="shrink-0 rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-300 tabular-nums">
                            {item.approxPrice}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">
                        {item.note}
                      </p>
                      <p className="mt-1.5 text-[11px] text-slate-400">
                        Where: {item.where}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {showClothes && (
              <div className="glass-colorful rounded-2xl border border-pink-400/30 p-4 sm:p-5">
                <h3 className="flex items-center gap-2 text-base font-extrabold text-gradient-aurora">
                  <Shirt className="h-4 w-4 text-pink-300" />
                  Famous Clothes &amp; Weaves ({guide.clothes.length})
                </h3>
                <ul className="mt-3 space-y-3">
                  {guide.clothes.map((item) => (
                    <li
                      key={item.name}
                      className="rounded-xl border border-slate-800 bg-[#0B1120]/75 p-3.5"
                    >
                      <p className="font-bold text-slate-100">{item.name}</p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">
                        {item.note}
                      </p>
                      <p className="mt-1.5 text-[11px] text-slate-400">
                        Where: {item.where}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {showProducts && (
              <div className="glass-colorful rounded-2xl border border-emerald-400/30 p-4 sm:p-5">
                <h3 className="flex items-center gap-2 text-base font-extrabold text-gradient-emerald">
                  <ShoppingBag className="h-4 w-4 text-emerald-300" />
                  Famous Local Products ({guide.products.length})
                </h3>
                <ul className="mt-3 space-y-3">
                  {guide.products.map((item) => (
                    <li
                      key={item.name}
                      className="overflow-hidden rounded-xl border border-emerald-400/25 bg-[#0B1120]/80 transition hover:border-emerald-400/60"
                    >
                      {item.image && (
                        <div className="relative aspect-[16/9] overflow-hidden bg-slate-900">
                          <img
                            src={item.image}
                            alt={item.name}
                            loading="lazy"
                            className="h-full w-full object-cover transition duration-300 hover:scale-[1.03]"
                          />
                          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#0B1120] to-transparent" />
                        </div>
                      )}
                      <div className="p-3.5">
                        <p className="font-bold text-slate-100">{item.name}</p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-300">
                          {item.note}
                        </p>
                        <p className="mt-1.5 text-[11px] text-emerald-200/80">
                          Where: {item.where}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
