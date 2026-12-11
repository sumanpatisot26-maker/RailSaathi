import { env } from '../config/env.js';
import { isDbConnected } from '../config/db.js';
import { HotelBooking } from '../models/HotelBooking.js';
import {
  ALL_STATION_STAYS,
  DEMO_HOTEL_STATIONS,
} from './providers/demo/hotelsDemo.js';
import { DEMO_PNRS } from './providers/demo/trainsDemo.js';
import { getBookedPnrRecord } from './trainService.js';
import { incrementUserUsage } from './authService.js';
import { getUserFeeWaiver, recordRevenueEvent } from './monetizationService.js';
import { validateFestivalPromo } from './festivalsService.js';

const AC_CLASSES = new Set(['1A', '2A', '3A', '3E', 'EC', 'CC', 'EV']);

const memoryHotelBookings = new Map();

function createError(message, statusCode, code) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
}

export async function getHotelStations() {
  void env.hotelApiKey;
  return {
    stations: DEMO_HOTEL_STATIONS,
    isDemo: true,
    dataLabel: 'Demo data',
  };
}

export async function getHotelsNearStation({
  stationCode = 'MMCT',
  stayType = 'ALL',
  maxPrice,
  minRating,
  maxDistanceKm,
  sortBy = 'distance_asc',
} = {}) {
  void env.hotelApiKey;

  const code = String(stationCode || 'MMCT').trim().toUpperCase();
  const station = DEMO_HOTEL_STATIONS.find((s) => s.code === code);
  if (!station) {
    throw createError(
      `No hotels or dormitories available for station ${code} in demo data.`,
      404,
      'HOTEL_STATION_NOT_FOUND'
    );
  }

  let hotels = ALL_STATION_STAYS.filter((h) => h.stationCode === code);

  const normalizedType = String(stayType || 'ALL').trim().toUpperCase();
  if (
    normalizedType === 'HOTEL' ||
    normalizedType === 'DORMITORY' ||
    normalizedType === 'WAITING_HALL'
  ) {
    hotels = hotels.filter((h) => h.stayType === normalizedType);
  }

  if (maxPrice !== undefined && maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
    hotels = hotels.filter((h) => h.pricePerNight <= Number(maxPrice));
  }
  if (minRating !== undefined && minRating !== '' && !Number.isNaN(Number(minRating))) {
    hotels = hotels.filter((h) => h.rating >= Number(minRating));
  }
  if (
    maxDistanceKm !== undefined &&
    maxDistanceKm !== '' &&
    !Number.isNaN(Number(maxDistanceKm))
  ) {
    hotels = hotels.filter((h) => h.distanceKm <= Number(maxDistanceKm));
  }

  const sorters = {
    distance_asc: (a, b) => a.distanceKm - b.distanceKm,
    price_asc: (a, b) => a.pricePerNight - b.pricePerNight,
    rating_desc: (a, b) => b.rating - a.rating,
  };
  const sorter = sorters[sortBy] || sorters.distance_asc;
  hotels = [...hotels].sort(sorter);

  return {
    station,
    hotels,
    isDemo: true,
    dataLabel: 'Demo data',
  };
}

export async function checkWaitingHallByPnr(rawPnr) {
  const pnr = String(rawPnr || '').replace(/\D/g, '').slice(0, 10);
  if (!/^\d{10}$/.test(pnr)) {
    throw createError(
      'Enter a valid 10-digit PNR number to verify AC / Sleeper Waiting Hall access.',
      400,
      'INVALID_PNR'
    );
  }

  const demoRecord = getBookedPnrRecord(pnr) || DEMO_PNRS[pnr] || null;
  const travelClass = demoRecord?.travelClass || 'SL';
  const isAcEligible = AC_CLASSES.has(travelClass);
  const boardingCode = demoRecord?.boardingStation?.code || '';
  const destCode = demoRecord?.destinationStation?.code || '';
  const matchedStation =
    DEMO_HOTEL_STATIONS.find((s) => s.code === boardingCode) ||
    DEMO_HOTEL_STATIONS.find((s) => s.code === destCode) ||
    null;

  return {
    pnr,
    knownDemoPnr: Boolean(demoRecord),
    trainNumber: demoRecord?.trainNumber || null,
    trainName: demoRecord?.trainName || 'Manual 10-Digit PNR Verification',
    journeyDate: demoRecord?.journeyDate || new Date().toISOString().slice(0, 10),
    travelClass,
    classLabel:
      demoRecord?.classLabel || 'Sleeper (SL) · Or switch class manually below',
    isAcEligible,
    hallEligibility: isAcEligible ? 'AC_AND_SLEEPER' : 'SLEEPER_FREE_AC_PAID',
    acPassPricePerGuest: isAcEligible ? 0 : 50,
    sleeperPassPricePerGuest: 0,
    recommendedStation: matchedStation?.code || null,
    passengerCount: demoRecord?.passengers?.length || 1,
    isDemo: true,
    dataLabel: 'Demo PNR Verification',
  };
}

export async function createHotelBooking({
  clientId,
  userId = null,
  hotelId,
  slotType = 'NIGHT',
  pnr = '',
  ticketClass = '',
  checkInDate,
  checkOutDate,
  guests = 1,
  rooms = 1,
  guestName,
  guestPhone,
  promoCode = '',
}) {
  const hotel = ALL_STATION_STAYS.find((h) => h.id === hotelId);
  if (!hotel) {
    throw createError('Selected hotel, dormitory, or waiting hall was not found.', 404, 'HOTEL_NOT_FOUND');
  }

  const station = DEMO_HOTEL_STATIONS.find((s) => s.code === hotel.stationCode);
  const cleanName = String(guestName || '').trim();
  const cleanPhone = String(guestPhone || '').replace(/\D/g, '');
  const cleanPnr = String(pnr || '').replace(/\D/g, '').slice(0, 10);

  if (cleanName.length < 2) {
    throw createError('Please enter guest full name.', 400, 'INVALID_GUEST_NAME');
  }
  if (!/^\d{10}$/.test(cleanPhone)) {
    throw createError(
      'Please enter a valid 10-digit mobile number.',
      400,
      'INVALID_PHONE'
    );
  }

  const isDorm = hotel.stayType === 'DORMITORY';
  const isWaitingHall = hotel.stayType === 'WAITING_HALL';

  if (isWaitingHall && !/^\d{10}$/.test(cleanPnr)) {
    throw createError(
      'A valid 10-digit PNR number is required for AC & Sleeper Waiting Hall entry.',
      400,
      'MISSING_PNR_FOR_HALL'
    );
  }

  let safeSlot = 'NIGHT';
  if (isDorm && ['12H_SLOT', '24H_SLOT'].includes(slotType)) {
    safeSlot = slotType;
  } else if (isWaitingHall) {
    safeSlot = ['4H_HALL', '8H_HALL'].includes(slotType) ? slotType : '4H_HALL';
  }

  const inDate = new Date(`${checkInDate}T00:00:00`);
  if (Number.isNaN(inDate.getTime())) {
    throw createError('Please enter a valid check-in date.', 400, 'INVALID_DATES');
  }

  let nights = 1;
  let effectiveCheckOut = String(checkOutDate || checkInDate);
  const safeGuests = Math.min(10, Math.max(1, Number(guests) || 1));
  const safeRooms = Math.min(6, Math.max(1, Number(rooms) || 1));
  let estimatedTotal = 0;

  const demoPnr = cleanPnr ? DEMO_PNRS[cleanPnr] : null;
  const resolvedClass = String(ticketClass || demoPnr?.travelClass || 'SL').toUpperCase();
  const hasAcTicket = AC_CLASSES.has(resolvedClass);

  if (isWaitingHall) {
    effectiveCheckOut = String(checkInDate);
    if (hotel.hallClass === 'AC') {
      estimatedTotal = hasAcTicket ? 0 : safeGuests * 50;
    } else {
      estimatedTotal = 0;
    }
  } else if (safeSlot === '12H_SLOT') {
    estimatedTotal = safeRooms * (hotel.slotPrice12h || Math.round(hotel.pricePerNight * 0.6));
    effectiveCheckOut = String(checkInDate);
  } else if (safeSlot === '24H_SLOT') {
    estimatedTotal = safeRooms * hotel.pricePerNight;
    const nextDay = new Date(inDate);
    nextDay.setDate(nextDay.getDate() + 1);
    effectiveCheckOut = nextDay.toISOString().slice(0, 10);
  } else {
    const outDate = new Date(`${checkOutDate}T00:00:00`);
    if (Number.isNaN(outDate.getTime())) {
      throw createError('Please enter valid check-in and check-out dates.', 400, 'INVALID_DATES');
    }
    const diffDays = Math.round((outDate - inDate) / (1000 * 60 * 60 * 24));
    if (diffDays < 1 || diffDays > 30) {
      throw createError(
        'Check-out date must be at least 1 night after check-in (max 30 nights).',
        400,
        'INVALID_DATE_RANGE'
      );
    }
    nights = diffDays;
    estimatedTotal = diffDays * safeRooms * hotel.pricePerNight;
  }

  const isPro = await getUserFeeWaiver(userId);
  const platformFee = isPro || (isWaitingHall && estimatedTotal === 0) ? 0 : isWaitingHall ? 10 : 20;
  const rawStayTotal = estimatedTotal;
  const promoOffer = validateFestivalPromo({ promoCode, baseAmount: rawStayTotal });
  const stayBaseTotal = promoOffer ? promoOffer.finalBaseAmount : rawStayTotal;
  const finalEstimatedTotal = stayBaseTotal + platformFee;
  const bookingCode = `RSH-${Math.floor(10000 + Math.random() * 90000)}`;

  const payload = {
    bookingCode,
    clientId: clientId || 'guest',
    userId,
    stayType: hotel.stayType || 'HOTEL',
    hallClass: hotel.hallClass || '',
    ticketClass: isWaitingHall ? resolvedClass : '',
    slotType: safeSlot,
    pnr: cleanPnr,
    hotelId: hotel.id,
    hotelName: hotel.name,
    hotelPhone: hotel.phone || '',
    stationCode: hotel.stationCode,
    stationName: station?.name || hotel.stationCode,
    checkInDate: String(checkInDate),
    checkOutDate: effectiveCheckOut,
    nights,
    guests: safeGuests,
    rooms: safeRooms,
    guestName: cleanName,
    guestPhone: cleanPhone,
    promoCode: promoOffer?.couponCode || '',
    discountAmount: promoOffer?.discountAmount || 0,
    platformFee,
    estimatedTotal: finalEstimatedTotal,
    status: isWaitingHall ? 'CONFIRMED' : 'REQUESTED',
  };

  if (userId) {
    await incrementUserUsage(userId, 'stayBookings');
  }
  if (finalEstimatedTotal > 0) {
    await recordRevenueEvent({
      userId,
      userName: cleanName,
      eventType: 'STAY_COMMISSION',
      grossAmountInr: finalEstimatedTotal,
      creatorEarningInr: platformFee + Math.round(stayBaseTotal * 0.08),
      paymentMethod: 'PARTNER_BOOKING',
      description: `${
        isWaitingHall
          ? `${hotel.hallClass} Waiting Hall`
          : hotel.stayType === 'DORMITORY'
          ? 'Dormitory'
          : 'Hotel'
      } ${bookingCode} (${hotel.stationCode})${
        isPro ? ' · Pro ₹0 fee + 8% share' : ' · Fee + 8% share'
      }`,
    });
  }

  if (isDbConnected()) {
    const created = await HotelBooking.create(payload);
    return {
      booking: created.toObject(),
      storage: 'mongodb',
      isDemo: true,
      dataLabel: 'Demo data',
    };
  }

  const memoryBooking = {
    ...payload,
    _id: bookingCode,
    createdAt: new Date().toISOString(),
  };
  const list = memoryHotelBookings.get(payload.clientId) || [];
  list.unshift(memoryBooking);
  memoryHotelBookings.set(payload.clientId, list);

  return {
    booking: memoryBooking,
    storage: 'memory-fallback',
    isDemo: true,
    dataLabel: 'Demo data',
  };
}

export async function getHotelBookings({ clientId, userId = null }) {
  if (isDbConnected()) {
    const filter = userId
      ? { $or: [{ userId }, { clientId }] }
      : { clientId };
    const bookings = await HotelBooking.find(filter)
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();
    return { bookings, storage: 'mongodb' };
  }

  const bookings = memoryHotelBookings.get(clientId) || [];
  return { bookings, storage: 'memory-fallback' };
}
