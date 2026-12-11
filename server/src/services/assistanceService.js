import { isDbConnected } from '../config/db.js';
import { StationAssistBooking } from '../models/StationAssistBooking.js';
import {
  ASSIST_STATIONS,
  ASSIST_VEHICLES,
} from './providers/demo/assistanceDemo.js';
import { getUserFeeWaiver, recordRevenueEvent } from './monetizationService.js';
import { validateFestivalPromo } from './festivalsService.js';

const memoryAssistBookings = new Map();

function createError(message, statusCode, code) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
}

export function getAssistanceDirectory({ stationCode = 'VSKP' } = {}) {
  const code = String(stationCode || 'VSKP').trim().toUpperCase();
  const activeStation =
    ASSIST_STATIONS.find((s) => s.code === code) || ASSIST_STATIONS[0];

  return {
    stations: ASSIST_STATIONS,
    activeStation,
    vehicles: ASSIST_VEHICLES,
    isDemo: true,
    dataLabel: 'Demo data',
  };
}

export async function createAssistBooking({
  clientId,
  userId = null,
  stationCode,
  vehicleType,
  pickupPoint,
  dropPoint = 'Coach Door / Boarding Berth',
  trainNumber = '',
  coachAndSeat = '',
  seniorName,
  passengerAge,
  passengers = 1,
  attendantNeeded = true,
  contactPhone,
  serviceDate,
  pickupTime = '10:00',
  promoCode = '',
}) {
  const code = String(stationCode || '').trim().toUpperCase();
  const station = ASSIST_STATIONS.find((s) => s.code === code);
  if (!station) {
    throw createError('Please select a valid railway station.', 400, 'INVALID_STATION');
  }

  const vehicle = ASSIST_VEHICLES.find((v) => v.id === vehicleType);
  if (!vehicle) {
    throw createError('Please choose a station assistance vehicle.', 400, 'INVALID_VEHICLE');
  }

  const cleanName = String(seniorName || '').trim();
  if (cleanName.length < 2) {
    throw createError('Senior citizen full name is required.', 400, 'INVALID_NAME');
  }

  const cleanAge = Number(passengerAge);
  if (!Number.isFinite(cleanAge) || cleanAge < 55 || cleanAge > 115) {
    throw createError(
      'Senior / Old-Age vehicle priority is for ages 55 and above (enter age 55–115).',
      400,
      'INVALID_AGE'
    );
  }

  const cleanPhone = String(contactPhone || '').replace(/\D/g, '').slice(0, 10);
  if (!/^\d{10}$/.test(cleanPhone)) {
    throw createError('Please enter a valid 10-digit contact mobile number.', 400, 'INVALID_PHONE');
  }

  const cleanPickup = String(pickupPoint || station.pickupPoints[0] || '').trim();
  const cleanDrop = String(dropPoint || 'Coach Door').trim();
  const cleanPax = Math.min(4, Math.max(1, Number(passengers) || 1));

  // 80+ super-senior priority rides free
  const rawBaseFare = cleanAge >= 80 ? 0 : vehicle.pricePerPax * cleanPax;
  const promoOffer = validateFestivalPromo({ promoCode, baseAmount: rawBaseFare });
  const baseFare = promoOffer ? promoOffer.finalBaseAmount : rawBaseFare;

  const isPro = await getUserFeeWaiver(userId);
  const platformFee = isPro || cleanAge >= 80 ? 0 : 5;
  const totalAmount = baseFare + platformFee;
  const bookingCode = `RSA-${Math.floor(10000 + Math.random() * 90000)}`;

  const payload = {
    bookingCode,
    clientId: clientId || 'guest',
    userId,
    stationCode: station.code,
    stationName: station.name,
    helplinePhone: station.helplinePhone,
    vehicleType: vehicle.id,
    vehicleName: vehicle.name,
    pickupPoint: cleanPickup,
    dropPoint: cleanDrop,
    trainNumber: String(trainNumber || '').trim(),
    coachAndSeat: String(coachAndSeat || '').trim().toUpperCase(),
    seniorName: cleanName,
    passengerAge: cleanAge,
    passengers: cleanPax,
    attendantNeeded: Boolean(attendantNeeded),
    contactPhone: cleanPhone,
    serviceDate: String(serviceDate || new Date().toISOString().slice(0, 10)),
    pickupTime: String(pickupTime || '10:00'),
    promoCode: promoOffer?.couponCode || '',
    discountAmount: promoOffer?.discountAmount || 0,
    baseFare,
    platformFee,
    totalAmount,
    status: 'CONFIRMED',
  };

  if (totalAmount > 0) {
    await recordRevenueEvent({
      userId,
      userName: cleanName,
      eventType: 'TRANSIT_COMMISSION',
      grossAmountInr: totalAmount,
      creatorEarningInr: platformFee + Math.max(2, Math.round(baseFare * 0.08)),
      paymentMethod: 'STATION_VEHICLE',
      description: `Senior Vehicle ${bookingCode} (${station.code}: ${vehicle.id})`,
    });
  }

  if (isDbConnected()) {
    const created = await StationAssistBooking.create(payload);
    return {
      booking: created.toObject(),
      storage: 'mongodb',
      isDemo: true,
      dataLabel: 'Demo data',
    };
  }

  const memDoc = {
    ...payload,
    _id: bookingCode,
    createdAt: new Date().toISOString(),
  };
  const existing = memoryAssistBookings.get(payload.clientId) || [];
  existing.unshift(memDoc);
  memoryAssistBookings.set(payload.clientId, existing);

  return {
    booking: memDoc,
    storage: 'memory-fallback',
    isDemo: true,
    dataLabel: 'Demo data',
  };
}

export async function getAssistBookings({ clientId, userId = null }) {
  if (isDbConnected()) {
    const filter = userId
      ? { $or: [{ userId }, { clientId }] }
      : { clientId };
    const bookings = await StationAssistBooking.find(filter)
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();
    return { bookings, storage: 'mongodb' };
  }

  const bookings = memoryAssistBookings.get(clientId) || [];
  return { bookings, storage: 'memory-fallback' };
}
