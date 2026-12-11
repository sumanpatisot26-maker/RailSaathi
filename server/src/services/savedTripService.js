import { isDbConnected } from '../config/db.js';
import { SavedTrip } from '../models/SavedTrip.js';
import { getPnrStatus } from './trainService.js';

const memoryTrips = new Map();

function createError(message, statusCode, code) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
}

export async function getSavedTrips(userId) {
  const uid = String(userId);
  if (isDbConnected()) {
    const trips = await SavedTrip.find({ userId: uid })
      .sort({ updatedAt: -1 })
      .lean();
    return { trips, storage: 'mongodb' };
  }

  const trips = [...(memoryTrips.get(uid) || [])].sort(
    (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)
  );
  return { trips, storage: 'memory-fallback' };
}

export async function saveTrip(userId, rawPnr) {
  const uid = String(userId);
  const pnrData = await getPnrStatus(rawPnr);
  const lead = pnrData.passengers?.[0] || {};

  const tripPayload = {
    userId: uid,
    pnr: pnrData.pnr,
    trainNumber: pnrData.trainNumber,
    trainName: pnrData.trainName,
    journeyDate: pnrData.journeyDate,
    boardingStation: {
      code: pnrData.boardingStation.code,
      name: pnrData.boardingStation.name,
    },
    destinationStation: {
      code: pnrData.destinationStation.code,
      name: pnrData.destinationStation.name,
    },
    travelClass: pnrData.travelClass,
    coach: lead.coach || '--',
    berthNumber: lead.berthNumber ?? null,
    berthType: lead.berthType || '',
    currentStatus: lead.currentStatus || '',
  };

  if (isDbConnected()) {
    const saved = await SavedTrip.findOneAndUpdate(
      { userId: uid, pnr: pnrData.pnr },
      { $set: tripPayload },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean();
    return { trip: saved, storage: 'mongodb' };
  }

  const list = (memoryTrips.get(uid) || []).filter((t) => t.pnr !== pnrData.pnr);
  const memTrip = {
    ...tripPayload,
    _id: `trip-${pnrData.pnr}`,
    updatedAt: new Date().toISOString(),
  };
  list.unshift(memTrip);
  memoryTrips.set(uid, list);
  return { trip: memTrip, storage: 'memory-fallback' };
}

export async function deleteSavedTrip(userId, tripId) {
  const uid = String(userId);
  if (isDbConnected()) {
    const deleted = await SavedTrip.findOneAndDelete({
      _id: tripId,
      userId: uid,
    }).lean();
    if (!deleted) {
      throw createError('Saved trip not found.', 404, 'TRIP_NOT_FOUND');
    }
    return { deleted: true };
  }

  const existing = memoryTrips.get(uid) || [];
  const next = existing.filter((t) => String(t._id) !== String(tripId));
  if (next.length === existing.length) {
    throw createError('Saved trip not found.', 404, 'TRIP_NOT_FOUND');
  }
  memoryTrips.set(uid, next);
  return { deleted: true };
}
