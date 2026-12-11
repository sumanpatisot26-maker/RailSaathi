import { env } from '../config/env.js';
import { apiCache } from '../utils/ttlCache.js';
import { DEMO_LIVE_TRACKING, DEMO_PNRS, DEMO_TRAINS } from './providers/demo/trainsDemo.js';
import {
  ADDITIONAL_INDIA_TRAINS,
  INDIA_STATIONS,
} from './providers/demo/allIndiaTrainsDemo.js';

const PNR_REGEX = /^\d{10}$/;
const TRAIN_NUMBER_REGEX = /^\d{5}$/;
const bookedPnrStore = new Map();

export function registerBookedPnrRecord(record) {
  if (record?.pnr) {
    bookedPnrStore.set(record.pnr, record);
    apiCache.del(`pnr:${record.pnr}`);
  }
}

export function getBookedPnrRecord(pnr) {
  return bookedPnrStore.get(String(pnr || '').trim()) || null;
}

export { INDIA_STATIONS };

export const ALL_TRAINS = (() => {
  const seen = new Set();
  const combined = [];
  for (const t of [...DEMO_TRAINS, ...ADDITIONAL_INDIA_TRAINS]) {
    if (!seen.has(t.trainNumber)) {
      seen.add(t.trainNumber);
      combined.push({
        ...t,
        from: {
          ...t.from,
          state: t.from.state || INDIA_STATIONS[t.from.code]?.state || '',
        },
        to: {
          ...t.to,
          state: t.to.state || INDIA_STATIONS[t.to.code]?.state || '',
        },
      });
    }
  }
  return combined;
})();

function parseClockMinutes(hhmm) {
  const [h, m] = String(hhmm || '08:00').split(':').map(Number);
  return (Number.isFinite(h) ? h : 8) * 60 + (Number.isFinite(m) ? m : 0);
}

function formatClock(totalMinutes) {
  const mins = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = String(Math.floor(mins / 60)).padStart(2, '0');
  const m = String(mins % 60).padStart(2, '0');
  return `${h}:${m}`;
}

function parseDurationMinutes(durationStr) {
  const match = String(durationStr || '').match(/(\d+)h\s*(\d+)m/i);
  if (!match) return 720;
  return Number(match[1]) * 60 + Number(match[2]);
}

function buildDemoTrackingForTrain(train) {
  const stopCodes = [train.from.code, ...(train.via || []), train.to.code].filter(
    (code, idx, arr) => INDIA_STATIONS[code] && arr.indexOf(code) === idx
  );
  const totalDistanceKm = train.distanceKm || Math.max(250, (stopCodes.length - 1) * 260);
  const depMins = parseClockMinutes(train.departureTime);
  const totalMins = parseDurationMinutes(train.duration);

  const seed = Number(train.trainNumber) || 12000;
  const delayOptions = [0, 0, 5, 12, 18, 25];
  const delayMinutes = delayOptions[seed % delayOptions.length];
  const departedCount =
    stopCodes.length <= 2
      ? 1
      : Math.max(1, Math.min(stopCodes.length - 1, Math.floor(stopCodes.length / 2)));

  const stations = stopCodes.map((code, idx) => {
    const st = INDIA_STATIONS[code];
    const ratio = stopCodes.length > 1 ? idx / (stopCodes.length - 1) : 0;
    const isOrigin = idx === 0;
    const isDest = idx === stopCodes.length - 1;
    const schedArrMins = depMins + ratio * totalMins;
    const haltMinutes = isOrigin || isDest ? 0 : train.type === 'Vande Bharat' ? 3 : 5;
    const schedDepMins = schedArrMins + haltMinutes;
    const isDeparted = idx < departedCount;
    const stopDelay = isOrigin ? 0 : delayMinutes;

    return {
      sequence: idx + 1,
      code: st.code,
      name: st.name,
      day: 1 + Math.floor((ratio * totalMins + depMins) / 1440),
      distanceKm: Math.round(ratio * totalDistanceKm),
      platform: String(((seed + idx) % 8) + 1),
      scheduledArrival: isOrigin ? '--' : formatClock(schedArrMins),
      actualOrExpectedArrival: isOrigin ? '--' : formatClock(schedArrMins + stopDelay),
      scheduledDeparture: isDest ? '--' : formatClock(schedDepMins),
      actualOrExpectedDeparture: isDest ? '--' : formatClock(schedDepMins + stopDelay),
      haltMinutes,
      delayMinutes: stopDelay,
      status: isDeparted ? 'DEPARTED' : 'UPCOMING',
      lat: st.lat,
      lng: st.lng,
    };
  });

  const prevStop = stations[departedCount - 1];
  const nextStop = stations[departedCount] || stations[stations.length - 1];
  const currentCoords = {
    lat: Number(((prevStop.lat + nextStop.lat) / 2).toFixed(4)),
    lng: Number(((prevStop.lng + nextStop.lng) / 2).toFixed(4)),
  };
  const distanceCoveredKm = Math.round(
    (prevStop.distanceKm + nextStop.distanceKm) / 2
  );

  return {
    trainNumber: train.trainNumber,
    trainName: train.trainName,
    type: train.type,
    runDate: '2026-11-30',
    delayMinutes,
    currentStatusSummary:
      delayMinutes === 0 ? 'On Time' : `Running ${delayMinutes} min late`,
    currentLocation: `En route between ${prevStop.name} (${prevStop.code}) and ${nextStop.name} (${nextStop.code})`,
    currentCoords,
    distanceCoveredKm,
    totalDistanceKm,
    averageSpeedKmph: train.type === 'Vande Bharat' ? 102 : 76,
    previousStation: {
      code: prevStop.code,
      name: prevStop.name,
      departedAt: prevStop.actualOrExpectedDeparture,
      scheduledDeparture: prevStop.scheduledDeparture,
      delayMinutes: prevStop.delayMinutes,
      platform: prevStop.platform,
    },
    nextStation: {
      code: nextStop.code,
      name: nextStop.name,
      scheduledArrival: nextStop.scheduledArrival,
      expectedArrival: nextStop.actualOrExpectedArrival,
      delayMinutes: nextStop.delayMinutes,
      distanceRemainingKm: Math.max(5, nextStop.distanceKm - distanceCoveredKm),
      platform: nextStop.platform,
    },
    stations,
  };
}

function createServiceError(message, statusCode, code) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}

/**
 * Service layer for train & PNR data.
 * Currently backed by realistic demo data; swap in a live provider using
 * `env.railApiKey` without altering Express routes or client code.
 */
export async function getPnrStatus(rawPnr) {
  const pnr = String(rawPnr || '').trim();
  if (!PNR_REGEX.test(pnr)) {
    throw createServiceError(
      'Invalid PNR number. Please enter a 10-digit numeric PNR.',
      400,
      'INVALID_PNR'
    );
  }

  // Future live API hook: if (env.railApiKey) { ... }
  void env.railApiKey;

  const record = bookedPnrStore.get(pnr) || DEMO_PNRS[pnr];
  if (!record) {
    throw createServiceError(
      `No PNR record found for ${pnr} in demo data.`,
      404,
      'PNR_NOT_FOUND'
    );
  }

  return {
    ...record,
    isDemo: true,
    dataLabel: bookedPnrStore.has(pnr) ? 'Booked Demo Ticket' : 'Demo data',
    checkedAt: new Date().toISOString(),
  };
}

export async function searchTrains(rawQuery, { limit = 30 } = {}) {
  const query = String(rawQuery || '').trim();
  const parsedLimit = Math.min(500, Math.max(1, Number(limit) || 30));

  const enrichTrain = (t) => ({
    ...t,
    viaStations: (t.via || []).map((code) => {
      const st = INDIA_STATIONS[code];
      return {
        code,
        name: st?.name || code,
        state: st?.state || '',
      };
    }),
  });

  if (!query) {
    return {
      trains: ALL_TRAINS.slice(0, parsedLimit).map(enrichTrain),
      totalCount: ALL_TRAINS.length,
      catalogSize: ALL_TRAINS.length,
      isDemo: true,
      dataLabel: 'Demo data',
    };
  }

  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matched = ALL_TRAINS.filter((train) => {
    const stationFields = (code) => {
      const st = INDIA_STATIONS[code];
      if (!st) return code;
      return `${code} ${st.name} ${st.state || ''} ${(st.districts || []).join(' ')}`;
    };

    const haystack = [
      train.trainNumber,
      train.trainName,
      train.type,
      stationFields(train.from.code),
      stationFields(train.to.code),
      ...(train.via || []).map(stationFields),
    ]
      .join(' ')
      .toLowerCase();

    return tokens.every((tok) => haystack.includes(tok));
  });

  return {
    trains: matched.slice(0, parsedLimit).map(enrichTrain),
    totalCount: matched.length,
    catalogSize: ALL_TRAINS.length,
    isDemo: true,
    dataLabel: 'Demo data',
  };
}

export function getTrainsByStationOrLocation(stationCode, { query = '', limit = 200 } = {}) {
  const code = String(stationCode || '').trim().toUpperCase();
  const qLower = String(query || '').trim().toLowerCase();

  const matches = ALL_TRAINS.filter((t) => {
    if (code) {
      if (
        t.from.code === code ||
        t.to.code === code ||
        (t.via || []).includes(code)
      ) {
        return true;
      }
    }
    if (qLower) {
      const stationHay = (v) => {
        const st = INDIA_STATIONS[v];
        return st
          ? `${st.name} ${st.state || ''} ${(st.districts || []).join(' ')}`
          : v;
      };
      const hay = [
        stationHay(t.from.code),
        stationHay(t.to.code),
        ...(t.via || []).map(stationHay),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(qLower);
    }
    return false;
  });

  return {
    totalCount: matches.length,
    trains: matches.slice(0, limit).map((t) => ({
      ...t,
      viaStations: (t.via || []).map((v) => {
        const st = INDIA_STATIONS[v];
        return { code: v, name: st?.name || v, state: st?.state || '' };
      }),
    })),
  };
}

export async function getLiveTracking(rawTrainNumber, rawDate) {
  const trainNumber = String(rawTrainNumber || '').trim();
  if (!TRAIN_NUMBER_REGEX.test(trainNumber)) {
    throw createServiceError(
      'Invalid train number. Please enter a 5-digit train number (e.g. 12952).',
      400,
      'INVALID_TRAIN_NUMBER'
    );
  }

  // Future live API hook: if (env.railApiKey) { ... }
  void env.railApiKey;

  let record = DEMO_LIVE_TRACKING[trainNumber];
  if (!record) {
    const dirTrain = ALL_TRAINS.find((t) => t.trainNumber === trainNumber);
    if (dirTrain) {
      record = buildDemoTrackingForTrain(dirTrain);
    }
  }

  if (!record) {
    throw createServiceError(
      `Live tracking data not found for train ${trainNumber} in demo data.`,
      404,
      'TRAIN_NOT_FOUND'
    );
  }

  return {
    ...record,
    runDate: rawDate ? String(rawDate).trim() : record.runDate,
    isDemo: true,
    dataLabel: 'Demo data',
    updatedAt: new Date().toISOString(),
  };
}

export async function getTrainRouteMap(rawTrainNumber) {
  const tracking = await getLiveTracking(rawTrainNumber);
  return {
    trainNumber: tracking.trainNumber,
    trainName: tracking.trainName,
    type: tracking.type,
    delayMinutes: tracking.delayMinutes,
    currentStatusSummary: tracking.currentStatusSummary,
    currentLocation: tracking.currentLocation,
    currentCoords: tracking.currentCoords,
    averageSpeedKmph: tracking.averageSpeedKmph,
    previousStation: tracking.previousStation,
    nextStation: tracking.nextStation,
    stations: tracking.stations.map((s) => ({
      sequence: s.sequence,
      code: s.code,
      name: s.name,
      distanceKm: s.distanceKm,
      platform: s.platform,
      actualOrExpectedArrival: s.actualOrExpectedArrival,
      actualOrExpectedDeparture: s.actualOrExpectedDeparture,
      delayMinutes: s.delayMinutes,
      status: s.status,
      lat: s.lat,
      lng: s.lng,
    })),
    isDemo: true,
    dataLabel: 'Demo data',
    updatedAt: tracking.updatedAt,
  };
}
