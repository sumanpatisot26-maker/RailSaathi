import {
  DEMO_EMERGENCY_CENTERS,
  DEMO_EMERGENCY_STATIONS,
  NATIONAL_HELPLINES,
} from './providers/demo/emergencyDemo.js';
import { getLiveTracking } from './trainService.js';

function createError(message, statusCode, code) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
}

export async function getEmergencyStations() {
  return {
    stations: DEMO_EMERGENCY_STATIONS,
    helplines: NATIONAL_HELPLINES,
    isDemo: true,
    dataLabel: 'Demo data',
  };
}

export async function getEmergencyCenters({
  stationCode,
  trainNumber,
  category = 'ALL',
} = {}) {
  let resolvedCode = String(stationCode || '').trim().toUpperCase();
  let trainContext = null;

  if (!resolvedCode && trainNumber) {
    let tracking = null;
    try {
      tracking = await getLiveTracking(trainNumber);
    } catch {
      tracking = null;
    }
    if (tracking) {
      trainContext = {
        trainNumber: tracking.trainNumber,
        trainName: tracking.trainName,
        previousStation: tracking.previousStation,
        nextStation: tracking.nextStation,
      };
      resolvedCode = tracking.nextStation?.code || tracking.previousStation?.code || 'NDLS';
    }
  }

  if (!resolvedCode) {
    resolvedCode = 'NDLS';
  }

  const station = DEMO_EMERGENCY_STATIONS.find((s) => s.code === resolvedCode);
  if (!station) {
    throw createError(
      `No emergency center listings found for station ${resolvedCode} in demo data.`,
      404,
      'EMERGENCY_STATION_NOT_FOUND'
    );
  }

  const normalizedCategory = String(category || 'ALL').trim().toUpperCase();
  let centers = DEMO_EMERGENCY_CENTERS.filter((c) => c.stationCode === resolvedCode);

  if (normalizedCategory && normalizedCategory !== 'ALL') {
    centers = centers.filter((c) => c.category === normalizedCategory);
  }

  centers = [...centers].sort((a, b) => a.distanceKm - b.distanceKm);

  return {
    station,
    trainContext,
    helplines: NATIONAL_HELPLINES,
    centers,
    isDemo: true,
    dataLabel: 'Demo data',
  };
}
