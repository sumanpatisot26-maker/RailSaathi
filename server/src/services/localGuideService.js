import {
  DEMO_LOCAL_GUIDES,
  STATION_GUIDE_ALIAS,
} from './providers/demo/localGuideDemo.js';
import { INDIA_STATIONS } from './providers/demo/allIndiaTrainsDemo.js';
import {
  getLiveTracking,
  getTrainsByStationOrLocation,
} from './trainService.js';
import { getFestivalsForState } from './festivalsService.js';

const LOCATION_QUERY_ALIASES = {
  mp: 'BPL',
  odisha: 'BBS',
  orissa: 'BBS',
  andhra: 'VSKP',
  'andhra pradesh': 'VSKP',
  'andhra prdesh': 'VSKP',
  ap: 'BZA',
  assam: 'GHY',
  sikkim: 'NJP',
  manipur: 'KHGS',
  kashmir: 'SINA',
  'jammu & kashmir': 'SINA',
  jammu: 'JAT',
  delhi: 'NDLS',
  mumbai: 'MMCT',
  bengaluru: 'SBC',
  bangalore: 'SBC',
  kolkata: 'HWH',
  hyderabad: 'SC',
  kerala: 'ERS',
  rajasthan: 'JP',
  gujarat: 'ADI',
  'tamil nadu': 'MAS',
  karnataka: 'SBC',
  maharashtra: 'PUNE',
  bihar: 'PNBE',
  'uttar pradesh': 'BSB',
  up: 'BSB',
  punjab: 'ASR',
  haryana: 'UMB',
  uttarakhand: 'DDN',
  himachal: 'SML',
  'himachal pradesh': 'SML',
  chandigarh: 'CDG',
  goa: 'MAO',
  kanyakumari: 'CAPE',
  kanniyakumari: 'CAPE',
};

function createError(message, statusCode, code) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function resolveGuideKey(stationCode) {
  const code = String(stationCode || '').trim().toUpperCase();
  if (DEMO_LOCAL_GUIDES[code]) return code;
  if (STATION_GUIDE_ALIAS[code]) return STATION_GUIDE_ALIAS[code];
  return null;
}

function findStationByQuery(rawQuery) {
  const q = String(rawQuery || '').trim();
  if (!q) return null;
  const qLower = q.toLowerCase();
  const qUpper = q.toUpperCase();

  if (INDIA_STATIONS[qUpper]) {
    return INDIA_STATIONS[qUpper];
  }

  const aliasCode = LOCATION_QUERY_ALIASES[qLower];
  if (aliasCode && INDIA_STATIONS[aliasCode]) {
    return INDIA_STATIONS[aliasCode];
  }

  const allStations = Object.values(INDIA_STATIONS);

  // Exact city/station name match first
  const exactName = allStations.find(
    (s) => s.name.toLowerCase() === qLower || s.state.toLowerCase() === qLower
  );
  if (exactName) return exactName;

  // Guide city match
  const guideMatch = Object.values(DEMO_LOCAL_GUIDES).find(
    (g) => g.city.toLowerCase().includes(qLower) || g.state.toLowerCase().includes(qLower)
  );
  if (guideMatch && INDIA_STATIONS[guideMatch.stationCode]) {
    return INDIA_STATIONS[guideMatch.stationCode];
  }

  // Partial station name, district, or state match
  const partial = allStations.find(
    (s) =>
      s.name.toLowerCase().includes(qLower) ||
      s.state.toLowerCase().includes(qLower) ||
      (s.districts || []).some((d) => d.toLowerCase().includes(qLower)) ||
      s.code.toLowerCase() === qLower
  );
  return partial || null;
}

export async function getLocalGuideCities() {
  const cities = Object.values(DEMO_LOCAL_GUIDES).map((g) => ({
    stationCode: g.stationCode,
    city: g.city,
    state: g.state,
    foodCount: g.foods.length,
    clothesCount: g.clothes.length,
    productCount: g.products.length,
  }));

  return {
    cities,
    isDemo: true,
    dataLabel: 'Demo data',
  };
}

export async function getLocalGuide({
  stationCode,
  lat,
  lng,
  trainNumber,
  query,
} = {}) {
  let locationSource = 'manual';
  let resolvedStation = null;
  let distanceKm = null;
  let trainContext = null;
  let trainSearchQuery = '';

  const hasCoords =
    lat !== undefined &&
    lng !== undefined &&
    lat !== '' &&
    lng !== '' &&
    !Number.isNaN(Number(lat)) &&
    !Number.isNaN(Number(lng));

  if (hasCoords) {
    const userLat = Number(lat);
    const userLng = Number(lng);
    if (userLat < -90 || userLat > 90 || userLng < -180 || userLng > 180) {
      throw createError('Invalid GPS coordinates.', 400, 'INVALID_COORDINATES');
    }

    let bestStation = null;
    let bestDistance = Infinity;
    for (const st of Object.values(INDIA_STATIONS)) {
      if (!resolveGuideKey(st.code)) continue;
      const dist = haversineKm(userLat, userLng, st.lat, st.lng);
      if (dist < bestDistance) {
        bestDistance = dist;
        bestStation = st;
      }
    }

    if (bestStation) {
      resolvedStation = bestStation;
      distanceKm = Math.round(bestDistance * 10) / 10;
      locationSource = 'gps';
    }
  } else if (query && String(query).trim()) {
    const q = String(query).trim();
    const matched = findStationByQuery(q);
    if (!matched) {
      throw createError(
        `No Indian station or city found matching "${q}". Try Puri, Pune, Hadapsar, Visakhapatnam, Mumbai, Odisha, or Kashmir.`,
        404,
        'LOCATION_NOT_FOUND'
      );
    }
    resolvedStation = matched;
    trainSearchQuery = q;
    locationSource = 'search';
  } else if (stationCode) {
    const cleanCode = String(stationCode).trim().toUpperCase();
    const guideKey = resolveGuideKey(cleanCode);
    if (!guideKey && !INDIA_STATIONS[cleanCode]) {
      throw createError(
        `Local specialties are not available for station ${cleanCode} in demo data.`,
        404,
        'LOCAL_GUIDE_NOT_FOUND'
      );
    }
    resolvedStation = INDIA_STATIONS[cleanCode] || {
      code: guideKey,
      name: DEMO_LOCAL_GUIDES[guideKey].city,
      state: DEMO_LOCAL_GUIDES[guideKey].state,
    };
    locationSource = 'station';
  } else if (trainNumber) {
    const tracking = await getLiveTracking(trainNumber);
    const nextCode = tracking.nextStation?.code || tracking.previousStation?.code;
    const guideKey = resolveGuideKey(nextCode) || 'NDLS';
    resolvedStation = INDIA_STATIONS[nextCode] || INDIA_STATIONS[guideKey];
    trainContext = {
      trainNumber: tracking.trainNumber,
      trainName: tracking.trainName,
      nextStation: tracking.nextStation,
    };
    locationSource = 'train';
  }

  if (!resolvedStation) {
    resolvedStation = INDIA_STATIONS.PUNE;
  }

  const finalKey = resolveGuideKey(resolvedStation.code) || 'PUNE';
  const guide = DEMO_LOCAL_GUIDES[finalKey];

  const isStateOrDistrictSearch =
    trainSearchQuery &&
    (resolvedStation.state.toLowerCase() === trainSearchQuery.toLowerCase() ||
      (resolvedStation.districts || []).some((d) =>
        d.toLowerCase().includes(trainSearchQuery.toLowerCase())
      ) ||
      LOCATION_QUERY_ALIASES[trainSearchQuery.toLowerCase()] !== undefined);

  const trainsInfo = getTrainsByStationOrLocation(
    isStateOrDistrictSearch ? '' : resolvedStation.code,
    {
      query: isStateOrDistrictSearch
        ? trainSearchQuery.toLowerCase() === resolvedStation.state.toLowerCase() ||
          LOCATION_QUERY_ALIASES[trainSearchQuery.toLowerCase()] !== undefined
          ? resolvedStation.state
          : trainSearchQuery
        : trainSearchQuery || resolvedStation.name,
      limit: 200,
    }
  );

  const stateName = resolvedStation.state || guide.state;
  return {
    locationSource,
    distanceKm,
    station: {
      code: resolvedStation.code,
      name: resolvedStation.name,
      state: stateName,
    },
    trainContext,
    guide,
    stateFestivals: getFestivalsForState(stateName),
    trainsTotalCount: trainsInfo.totalCount,
    trains: trainsInfo.trains,
    isDemo: true,
    dataLabel: 'Demo data',
  };
}
