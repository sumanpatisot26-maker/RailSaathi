import { isDbConnected } from '../config/db.js';
import { TransitBooking } from '../models/TransitBooking.js';
import {
  DEMO_BUSES,
  DEMO_METRO_SYSTEMS,
} from './providers/demo/transitDemo.js';
import { getUserFeeWaiver, recordRevenueEvent } from './monetizationService.js';
import { validateFestivalPromo } from './festivalsService.js';

const memoryTransitBookings = new Map();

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

export async function getMetroData({ cityId = '', lat, lng } = {}) {
  const hasCoords =
    lat !== undefined &&
    lng !== undefined &&
    lat !== '' &&
    lng !== '' &&
    !Number.isNaN(Number(lat)) &&
    !Number.isNaN(Number(lng));

  let activeSystem = null;
  let nearestStation = null;
  let nearestDistanceKm = null;

  if (hasCoords) {
    const userLat = Number(lat);
    const userLng = Number(lng);
    let bestDist = Infinity;
    for (const sys of DEMO_METRO_SYSTEMS) {
      for (const line of sys.lines) {
        for (const st of line.stations) {
          const dist = haversineKm(userLat, userLng, st.lat, st.lng);
          if (dist < bestDist) {
            bestDist = dist;
            activeSystem = sys;
            nearestStation = { ...st, lineId: line.id, lineName: line.name };
          }
        }
      }
    }
    if (nearestStation) {
      nearestDistanceKm = Math.round(bestDist * 10) / 10;
    }
  }

  if (!activeSystem && cityId) {
    const q = String(cityId).trim().toUpperCase();
    activeSystem =
      DEMO_METRO_SYSTEMS.find(
        (s) => s.id === q || s.city.toUpperCase().includes(q)
      ) || null;
  }

  if (!activeSystem) {
    activeSystem = DEMO_METRO_SYSTEMS[0];
  }

  return {
    cities: DEMO_METRO_SYSTEMS.map((s) => ({
      id: s.id,
      city: s.city,
      operator: s.operator,
      lineCount: s.lines.length,
    })),
    activeSystem,
    nearestStation,
    nearestDistanceKm,
    isDemo: true,
    dataLabel: 'Demo data',
  };
}

export async function bookMetroTicket({
  clientId,
  userId = null,
  cityId,
  lineId,
  fromCode,
  toCode,
  passengers = 1,
  passengerName = 'Traveller',
  journeyDate,
}) {
  const sys = DEMO_METRO_SYSTEMS.find((s) => s.id === String(cityId || '').toUpperCase());
  if (!sys) {
    throw createError('Please select a valid Metro city.', 400, 'INVALID_METRO_CITY');
  }

  const line = sys.lines.find((l) => l.id === lineId) || sys.lines[0];
  const fromIdx = line.stations.findIndex((s) => s.code === fromCode);
  const toIdx = line.stations.findIndex((s) => s.code === toCode);

  if (fromIdx < 0 || toIdx < 0) {
    throw createError('Please choose valid origin and destination Metro stations.', 400, 'INVALID_STATIONS');
  }
  if (fromIdx === toIdx) {
    throw createError('Origin and destination Metro stations must be different.', 400, 'SAME_STATION');
  }

  const cleanPax = Math.min(6, Math.max(1, Number(passengers) || 1));
  const hops = Math.abs(toIdx - fromIdx);
  const perTicketFare = sys.baseFare + hops * sys.perStopFare;
  const baseFareTotal = perTicketFare * cleanPax;

  const isPro = await getUserFeeWaiver(userId);
  const platformFee = isPro ? 0 : 5;
  const totalAmount = baseFareTotal + platformFee;
  const ticketCode = `RSM-${Math.floor(10000 + Math.random() * 90000)}`;
  const qrToken = `RS-METRO-QR-${ticketCode}-${fromCode}-${toCode}`;

  const cleanName = String(passengerName || 'Traveller').trim() || 'Traveller';
  const payload = {
    bookingType: 'METRO',
    ticketCode,
    clientId: clientId || 'guest',
    userId,
    city: sys.city,
    lineName: line.name,
    fromName: `${line.stations[fromIdx].name} (${line.stations[fromIdx].code})`,
    toName: `${line.stations[toIdx].name} (${line.stations[toIdx].code})`,
    passengers: cleanPax,
    qrToken,
    travelDate: String(journeyDate || new Date().toISOString().slice(0, 10)),
    passengerName: cleanName,
    baseFareTotal,
    platformFee,
    totalAmount,
    status: 'CONFIRMED',
  };

  await recordRevenueEvent({
    userId,
    userName: cleanName,
    eventType: 'TRANSIT_COMMISSION',
    grossAmountInr: totalAmount,
    creatorEarningInr: platformFee + Math.max(2, Math.round(baseFareTotal * 0.06)),
    paymentMethod: 'METRO_QR_TICKET',
    description: `Metro QR ${ticketCode} (${sys.city}: ${fromCode} → ${toCode})`,
  });

  if (isDbConnected()) {
    const created = await TransitBooking.create(payload);
    return {
      booking: created.toObject(),
      storage: 'mongodb',
      isDemo: true,
      dataLabel: 'Demo data',
    };
  }

  const memDoc = {
    ...payload,
    _id: ticketCode,
    createdAt: new Date().toISOString(),
  };
  const list = memoryTransitBookings.get(payload.clientId) || [];
  list.unshift(memDoc);
  memoryTransitBookings.set(payload.clientId, list);

  return {
    booking: memDoc,
    storage: 'memory-fallback',
    isDemo: true,
    dataLabel: 'Demo data',
  };
}

export async function searchBuses({ q = '', acType = 'ALL', seatCategory = 'ALL' } = {}) {
  const query = String(q || '').trim().toLowerCase();
  const safeAc = String(acType || 'ALL').toUpperCase();
  const safeSeat = String(seatCategory || 'ALL').toUpperCase();

  let list = [...DEMO_BUSES];

  if (safeAc === 'AC' || safeAc === 'NON_AC') {
    list = list.filter((b) => b.acType === safeAc);
  }
  if (safeSeat === 'SLEEPER' || safeSeat === 'SEATER') {
    list = list.filter((b) => b.seatCategory === safeSeat);
  }
  if (query) {
    const tokens = query.split(/\s+/).filter(Boolean);
    list = list.filter((b) => {
      const hay = [
        b.operator,
        b.busType,
        b.acType === 'AC' ? 'ac' : 'non ac non-ac',
        b.from.name,
        b.from.code,
        b.to.name,
        b.to.code,
        ...b.boardingPoints,
      ]
        .join(' ')
        .toLowerCase();
      return tokens.every((tok) => hay.includes(tok));
    });
  }

  return {
    buses: list,
    totalCount: list.length,
    isDemo: true,
    dataLabel: 'Demo data',
  };
}

export async function bookBusTicket({
  clientId,
  userId = null,
  busId,
  travelDate,
  seats = 1,
  seatPreference = 'Window',
  boardingPoint = '',
  passengerName,
  passengerPhone,
  promoCode = '',
}) {
  const bus = DEMO_BUSES.find((b) => b.id === busId);
  if (!bus) {
    throw createError('Selected bus service not found.', 404, 'BUS_NOT_FOUND');
  }

  const cleanName = String(passengerName || '').trim();
  const cleanPhone = String(passengerPhone || '').replace(/\D/g, '').slice(0, 10);
  if (cleanName.length < 2) {
    throw createError('Passenger full name is required.', 400, 'INVALID_NAME');
  }
  if (!/^\d{10}$/.test(cleanPhone)) {
    throw createError('Please enter a valid 10-digit mobile number.', 400, 'INVALID_PHONE');
  }

  const cleanSeats = Math.min(6, Math.max(1, Number(seats) || 1));
  const rawBaseFareTotal = bus.fareInr * cleanSeats;
  const promoOffer = validateFestivalPromo({ promoCode, baseAmount: rawBaseFareTotal });
  const baseFareTotal = promoOffer ? promoOffer.finalBaseAmount : rawBaseFareTotal;

  const isPro = await getUserFeeWaiver(userId);
  const platformFee = isPro ? 0 : 15;
  const totalAmount = baseFareTotal + platformFee;
  const ticketCode = `RSB-${Math.floor(10000 + Math.random() * 90000)}`;

  const payload = {
    bookingType: 'BUS',
    ticketCode,
    clientId: clientId || 'guest',
    userId,
    busId: bus.id,
    operator: bus.operator,
    acType: bus.acType,
    busType: bus.busType,
    fromName: `${bus.from.name} (${bus.from.code})`,
    toName: `${bus.to.name} (${bus.to.code})`,
    passengers: cleanSeats,
    seatPreference: String(seatPreference || 'Window'),
    boardingPoint: String(boardingPoint || bus.boardingPoints[0] || ''),
    travelDate: String(travelDate || new Date().toISOString().slice(0, 10)),
    passengerName: cleanName,
    passengerPhone: cleanPhone,
    promoCode: promoOffer?.couponCode || '',
    discountAmount: promoOffer?.discountAmount || 0,
    baseFareTotal,
    platformFee,
    totalAmount,
    status: 'CONFIRMED',
  };

  await recordRevenueEvent({
    userId,
    userName: cleanName,
    eventType: 'TRANSIT_COMMISSION',
    grossAmountInr: totalAmount,
    creatorEarningInr: platformFee + Math.round(baseFareTotal * 0.08),
    paymentMethod: 'BUS_TICKET',
    description: `${bus.acType === 'AC' ? 'AC' : 'Non-AC'} Bus ${ticketCode} (${bus.from.code} → ${bus.to.code})`,
  });

  if (isDbConnected()) {
    const created = await TransitBooking.create(payload);
    return {
      booking: created.toObject(),
      storage: 'mongodb',
      isDemo: true,
      dataLabel: 'Demo data',
    };
  }

  const memDoc = {
    ...payload,
    _id: ticketCode,
    createdAt: new Date().toISOString(),
  };
  const list = memoryTransitBookings.get(payload.clientId) || [];
  list.unshift(memDoc);
  memoryTransitBookings.set(payload.clientId, list);

  return {
    booking: memDoc,
    storage: 'memory-fallback',
    isDemo: true,
    dataLabel: 'Demo data',
  };
}

export async function getTransitBookings({ clientId, userId = null, bookingType = '' }) {
  const safeType = String(bookingType || '').toUpperCase();

  if (isDbConnected()) {
    const baseFilter = userId
      ? { $or: [{ userId }, { clientId }] }
      : { clientId };
    if (safeType === 'METRO' || safeType === 'BUS') {
      baseFilter.bookingType = safeType;
    }
    const bookings = await TransitBooking.find(baseFilter)
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();
    return { bookings, storage: 'mongodb' };
  }

  let bookings = memoryTransitBookings.get(clientId) || [];
  if (safeType === 'METRO' || safeType === 'BUS') {
    bookings = bookings.filter((b) => b.bookingType === safeType);
  }
  return { bookings, storage: 'memory-fallback' };
}
