import { isDbConnected } from '../config/db.js';
import { TrainBooking } from '../models/TrainBooking.js';
import {
  ALL_TRAINS,
  INDIA_STATIONS,
  registerBookedPnrRecord,
} from './trainService.js';
import { incrementUserUsage } from './authService.js';
import { getUserFeeWaiver, recordRevenueEvent } from './monetizationService.js';
import { validateFestivalPromo } from './festivalsService.js';

const memoryTrainBookings = new Map();

export const TRAIN_QUOTAS = [
  { code: 'GN', label: 'General (GN)', multiplier: 1.0, note: 'Standard railway quota' },
  { code: 'TQ', label: 'Tatkal (TQ)', multiplier: 1.3, note: 'Priority last-minute seats (+30%)' },
  { code: 'PT', label: 'Premium Tatkal (PT)', multiplier: 1.45, note: 'Dynamic high-availability quota' },
  { code: 'LD', label: 'Ladies Quota (LD)', multiplier: 1.0, note: 'Dedicated berths for women travellers' },
  { code: 'SS', label: 'Senior Citizen (SS)', multiplier: 1.0, note: 'Lower berth priority for age 60+/45+' },
];

export const CLASS_CONFIG = {
  '1A': { code: '1A', label: 'AC First Class (1A)', perKm: 3.4, minFare: 1150, coachPrefix: 'H', seatsPerCoach: 24, isAc: true },
  '2A': { code: '2A', label: 'AC 2 Tier (2A)', perKm: 2.05, minFare: 680, coachPrefix: 'A', seatsPerCoach: 48, isAc: true },
  '3A': { code: '3A', label: 'AC 3 Tier (3A)', perKm: 1.42, minFare: 480, coachPrefix: 'B', seatsPerCoach: 64, isAc: true },
  '3E': { code: '3E', label: 'AC 3 Economy (3E)', perKm: 1.25, minFare: 420, coachPrefix: 'M', seatsPerCoach: 72, isAc: true },
  EC: { code: 'EC', label: 'Executive Chair Car (EC)', perKm: 2.45, minFare: 790, coachPrefix: 'E', seatsPerCoach: 56, isAc: true },
  CC: { code: 'CC', label: 'AC Chair Car (CC)', perKm: 1.35, minFare: 360, coachPrefix: 'C', seatsPerCoach: 78, isAc: true },
  SL: { code: 'SL', label: 'Sleeper Class (SL)', perKm: 0.56, minFare: 145, coachPrefix: 'S', seatsPerCoach: 72, isAc: false },
  '2S': { code: '2S', label: 'Second Sitting (2S)', perKm: 0.32, minFare: 65, coachPrefix: 'D', seatsPerCoach: 90, isAc: false },
};

const BERTH_LABELS_8 = ['LB', 'MB', 'UB', 'LB', 'MB', 'UB', 'SL', 'SU'];
const BERTH_LABELS_6 = ['LB', 'UB', 'LB', 'UB', 'SL', 'SU'];
const PREF_TO_CODE = {
  Lower: 'LB',
  Middle: 'MB',
  Upper: 'UB',
  'Side Lower': 'SL',
  'Side Upper': 'SU',
  Window: 'WS',
};

function createError(message, statusCode, code) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
}

function estimateTrainDistanceKm(train) {
  if (train.distanceKm && Number(train.distanceKm) > 0) {
    return Number(train.distanceKm);
  }
  const match = String(train.duration || '').match(/(\d+)h\s*(\d+)m/i);
  const mins = match ? Number(match[1]) * 60 + Number(match[2]) : 480;
  const avgKmph =
    train.type === 'Vande Bharat' || train.type === 'Rajdhani' || train.type === 'Shatabdi'
      ? 78
      : train.type === 'MEMU' || train.type === 'Local'
      ? 42
      : 58;
  return Math.max(85, Math.round((mins / 60) * avgKmph));
}

function computeClassPricing(train, clsCode, quotaCode = 'GN', dateStr = '') {
  const cfg = CLASS_CONFIG[clsCode] || CLASS_CONFIG.SL;
  const dist = estimateTrainDistanceKm(train);
  const typeFactor =
    train.type === 'Vande Bharat' || train.type === 'Rajdhani' || train.type === 'Tejas'
      ? 1.18
      : train.type === 'Shatabdi' || train.type === 'Duronto'
      ? 1.12
      : 1.0;

  const baseFare = Math.max(
    cfg.minFare,
    Math.round((dist * cfg.perKm * typeFactor) / 5) * 5
  );
  const quotaObj = TRAIN_QUOTAS.find((q) => q.code === quotaCode) || TRAIN_QUOTAS[0];
  const surcharge = Math.round(((baseFare * (quotaObj.multiplier - 1)) / 5)) * 5;
  const perPassengerFare = baseFare + surcharge;

  // Deterministic live-like demo availability by train + class + date
  const seedStr = `${train.trainNumber}-${clsCode}-${quotaCode}-${dateStr}`;
  let hash = 0;
  for (let i = 0; i < seedStr.length; i += 1) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) % 10000;
  }

  let statusCode = 'AVL';
  let statusText = 'AVAILABLE';
  let seatsLeft = 18 + (hash % 48);
  let confirmChance = 96;

  if (hash % 7 === 0) {
    statusCode = 'RAC';
    seatsLeft = 2 + (hash % 8);
    statusText = `RAC ${seatsLeft}`;
    confirmChance = 84;
  } else if (hash % 11 === 0) {
    statusCode = 'WL';
    seatsLeft = 3 + (hash % 12);
    statusText = `WL ${seatsLeft}`;
    confirmChance = 68;
  } else {
    statusText = `AVL ${seatsLeft}`;
  }

  return {
    code: cfg.code,
    label: cfg.label,
    baseFare,
    quotaSurcharge: surcharge,
    fareInr: perPassengerFare,
    isAc: cfg.isAc,
    statusCode,
    statusText,
    seatsLeft,
    confirmChance,
  };
}

function getTrainStopsSequence(train) {
  return [train.from.code, ...(train.via || []), train.to.code].filter(
    (c, idx, arr) => arr.indexOf(c) === idx
  );
}

function stationMatchesQuery(code, queryLower) {
  if (!queryLower) return true;
  const st = INDIA_STATIONS[code];
  const hay = st
    ? `${code} ${st.name} ${st.state || ''} ${(st.districts || []).join(' ')}`
    : code;
  return hay.toLowerCase().includes(queryLower);
}

export async function getTrainBookingStations() {
  const priorityCodes = [
    'NDLS', 'MMCT', 'CSMT', 'HWH', 'MAS', 'SBC', 'BZA', 'VSKP',
    'SC', 'PURI', 'BBS', 'PNBE', 'JP', 'ADI', 'LKO', 'CNB', 'PUNE', 'TPTY',
  ];
  const all = Object.values(INDIA_STATIONS);
  const prioritySet = new Set(priorityCodes);
  const top = priorityCodes
    .map((c) => INDIA_STATIONS[c])
    .filter(Boolean);
  const rest = all
    .filter((s) => !prioritySet.has(s.code))
    .sort((a, b) => a.name.localeCompare(b.name));

  return {
    stations: [...top, ...rest],
    quotas: TRAIN_QUOTAS,
    classes: Object.values(CLASS_CONFIG).map(({ code, label, isAc }) => ({
      code,
      label,
      isAc,
    })),
    isDemo: true,
    dataLabel: 'Demo data',
  };
}

export async function searchBookableTrains({
  from = '',
  to = '',
  date = '',
  quota = 'GN',
  travelClass = 'ALL',
  q = '',
  limit = 40,
} = {}) {
  const fromQ = String(from || '').trim().toLowerCase();
  const toQ = String(to || '').trim().toLowerCase();
  const freeQ = String(q || '').trim().toLowerCase();
  const cleanQuota = TRAIN_QUOTAS.some((qt) => qt.code === String(quota).toUpperCase())
    ? String(quota).toUpperCase()
    : 'GN';
  const cleanClass = String(travelClass || 'ALL').trim().toUpperCase();
  const cleanDate = String(date || new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const parsedLimit = Math.min(100, Math.max(1, Number(limit) || 40));

  const matched = ALL_TRAINS.filter((train) => {
    const stops = getTrainStopsSequence(train);

    if (fromQ && toQ) {
      const fromIdx = stops.findIndex((c) => stationMatchesQuery(c, fromQ));
      const toIdx = stops.findIndex((c, i) => i > fromIdx && stationMatchesQuery(c, toQ));
      if (fromIdx === -1 || toIdx === -1) return false;
    } else if (fromQ) {
      if (!stops.some((c) => stationMatchesQuery(c, fromQ))) return false;
    } else if (toQ) {
      if (!stops.some((c) => stationMatchesQuery(c, toQ))) return false;
    }

    if (cleanClass && cleanClass !== 'ALL') {
      const classes = train.classes?.length ? train.classes : ['SL', '2S'];
      if (!classes.includes(cleanClass)) return false;
    }

    if (freeQ) {
      const hay = [
        train.trainNumber,
        train.trainName,
        train.type,
        ...stops.map((c) => `${c} ${INDIA_STATIONS[c]?.name || ''} ${INDIA_STATIONS[c]?.state || ''}`),
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(freeQ)) return false;
    }

    return true;
  });

  const results = matched.slice(0, parsedLimit).map((train) => {
    const stops = getTrainStopsSequence(train);
    const matchedFromCode =
      (fromQ && stops.find((c) => stationMatchesQuery(c, fromQ))) || train.from.code;
    const matchedToCode =
      (toQ && stops.find((c) => stationMatchesQuery(c, toQ))) || train.to.code;

    const classes = (train.classes?.length ? train.classes : ['SL', '2S']).map((cls) =>
      computeClassPricing(train, cls, cleanQuota, cleanDate)
    );

    return {
      trainNumber: train.trainNumber,
      trainName: train.trainName,
      type: train.type,
      from: {
        code: matchedFromCode,
        name: INDIA_STATIONS[matchedFromCode]?.name || train.from.name,
      },
      to: {
        code: matchedToCode,
        name: INDIA_STATIONS[matchedToCode]?.name || train.to.name,
      },
      origin: train.from,
      destination: train.to,
      departureTime: train.departureTime,
      arrivalTime: train.arrivalTime,
      duration: train.duration,
      distanceKm: estimateTrainDistanceKm(train),
      runsOn: train.runsOn || ['Daily'],
      classAvailability: classes,
    };
  });

  return {
    trains: results,
    totalCount: matched.length,
    catalogSize: ALL_TRAINS.length,
    journeyDate: cleanDate,
    quota: cleanQuota,
    isDemo: true,
    dataLabel: 'Demo data',
  };
}

function allocatePassengerSeats(train, clsCode, quotaCode, journeyDate, passengers) {
  const cfg = CLASS_CONFIG[clsCode] || CLASS_CONFIG.SL;
  const pricing = computeClassPricing(train, clsCode, quotaCode, journeyDate);
  const coachNum = (Number(train.trainNumber) % 6) + 1;
  const coachCode = `${cfg.coachPrefix}${coachNum}`;
  const startSeat = 12 + ((Number(train.trainNumber) + passengers.length) % 30);

  const isConfirmed = pricing.statusCode === 'AVL';
  const overallStatus = isConfirmed
    ? 'CONFIRMED'
    : pricing.statusCode === 'RAC'
    ? 'RAC'
    : 'WL';

  const allocated = passengers.map((p, idx) => {
    const berthNum = ((startSeat + idx) % cfg.seatsPerCoach) + 1;
    let berthType = 'WS';
    if (clsCode === '3A' || clsCode === '3E' || clsCode === 'SL') {
      berthType = BERTH_LABELS_8[(berthNum - 1) % 8];
    } else if (clsCode === '2A') {
      berthType = BERTH_LABELS_6[(berthNum - 1) % 6];
    } else if (clsCode === '1A') {
      berthType = berthNum % 2 === 1 ? 'LB' : 'UB';
    }
    if (p.berthPreference && PREF_TO_CODE[p.berthPreference]) {
      berthType = PREF_TO_CODE[p.berthPreference];
    }

    const statusTag = isConfirmed
      ? `CNF / ${coachCode} / ${berthNum} (${berthType})`
      : pricing.statusCode === 'RAC'
      ? `RAC ${pricing.seatsLeft + idx}`
      : `WL ${pricing.seatsLeft + idx}`;

    return {
      name: p.name,
      age: p.age,
      gender: p.gender,
      berthPreference: p.berthPreference || 'No Preference',
      coach: isConfirmed ? coachCode : pricing.statusCode,
      berth: isConfirmed ? berthNum : 0,
      berthType: isConfirmed ? berthType : pricing.statusCode,
      bookingStatus: statusTag,
      currentStatus: statusTag,
    };
  });

  return { allocated, pricing, overallStatus };
}

export async function createTrainBooking({
  clientId,
  userId = null,
  trainNumber,
  fromCode,
  toCode,
  journeyDate,
  travelClass,
  quota = 'GN',
  passengers = [],
  includeInsurance = true,
  promoCode = '',
  contactPhone,
  contactEmail = '',
}) {
  const train = ALL_TRAINS.find((t) => t.trainNumber === String(trainNumber || '').trim());
  if (!train) {
    throw createError('Selected train was not found in catalog.', 404, 'TRAIN_NOT_FOUND');
  }

  const clsCode = String(travelClass || '').trim().toUpperCase();
  const availClasses = train.classes?.length ? train.classes : ['SL', '2S'];
  if (!availClasses.includes(clsCode)) {
    throw createError(
      `Class ${clsCode} is not available on train ${train.trainNumber}.`,
      400,
      'INVALID_CLASS'
    );
  }

  const quotaObj =
    TRAIN_QUOTAS.find((q) => q.code === String(quota || 'GN').toUpperCase()) ||
    TRAIN_QUOTAS[0];

  const cleanPhone = String(contactPhone || '').replace(/\D/g, '').slice(0, 10);
  if (!/^\d{10}$/.test(cleanPhone)) {
    throw createError('Enter a valid 10-digit passenger contact mobile number.', 400, 'INVALID_PHONE');
  }

  if (!Array.isArray(passengers) || passengers.length < 1 || passengers.length > 6) {
    throw createError('Add between 1 and 6 passengers to book a train ticket.', 400, 'INVALID_PASSENGERS');
  }

  const cleanPassengers = passengers.map((p, idx) => {
    const name = String(p?.name || '').trim();
    const age = Number(p?.age);
    const gender = ['Male', 'Female', 'Other'].includes(p?.gender) ? p.gender : 'Male';
    if (name.length < 2) {
      throw createError(`Passenger ${idx + 1} full name must be at least 2 characters.`, 400, 'INVALID_PASSENGER_NAME');
    }
    if (!Number.isFinite(age) || age < 1 || age > 115) {
      throw createError(`Passenger ${idx + 1} age must be between 1 and 115.`, 400, 'INVALID_PASSENGER_AGE');
    }
    return {
      name,
      age: Math.round(age),
      gender,
      berthPreference: String(p?.berthPreference || 'No Preference'),
    };
  });

  const cleanDate = String(journeyDate || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
    throw createError('Select a valid journey date (YYYY-MM-DD).', 400, 'INVALID_DATE');
  }

  const resolvedFrom = String(fromCode || train.from.code).toUpperCase();
  const resolvedTo = String(toCode || train.to.code).toUpperCase();
  const fromName = INDIA_STATIONS[resolvedFrom]?.name || train.from.name;
  const toName = INDIA_STATIONS[resolvedTo]?.name || train.to.name;

  const { allocated, pricing, overallStatus } = allocatePassengerSeats(
    train,
    clsCode,
    quotaObj.code,
    cleanDate,
    cleanPassengers
  );

  const count = cleanPassengers.length;
  const rawBaseFareTotal = pricing.baseFare * count;
  const quotaSurchargeTotal = pricing.quotaSurcharge * count;
  const fareSubtotal = rawBaseFareTotal + quotaSurchargeTotal;
  const promoOffer = validateFestivalPromo({ promoCode, baseAmount: fareSubtotal });
  const discountedFare = promoOffer ? promoOffer.finalBaseAmount : fareSubtotal;
  const insuranceFee = includeInsurance ? count : 0;

  const isPro = await getUserFeeWaiver(userId);
  const platformFee = isPro ? 0 : pricing.isAc ? 30 : 15;
  const estimatedTotal = discountedFare + insuranceFee + platformFee;

  let pnr = String(Math.floor(1000000000 + Math.random() * 8999999999));
  while (memoryTrainBookings.has(pnr)) {
    pnr = String(Math.floor(1000000000 + Math.random() * 8999999999));
  }
  const bookingCode = `RST-${Math.floor(10000 + Math.random() * 90000)}`;

  const payload = {
    pnr,
    bookingCode,
    clientId: clientId || 'guest',
    userId,
    trainNumber: train.trainNumber,
    trainName: train.trainName,
    trainType: train.type || 'Express',
    fromCode: resolvedFrom,
    fromName,
    toCode: resolvedTo,
    toName,
    departureTime: train.departureTime,
    arrivalTime: train.arrivalTime,
    duration: train.duration,
    journeyDate: cleanDate,
    travelClass: clsCode,
    classLabel: pricing.label,
    quota: quotaObj.code,
    quotaLabel: quotaObj.label,
    passengers: allocated,
    passengerCount: count,
    contactPhone: cleanPhone,
    contactEmail: String(contactEmail || '').trim(),
    baseFarePerPax: pricing.fareInr,
    baseFareTotal: rawBaseFareTotal,
    quotaSurcharge: quotaSurchargeTotal,
    insuranceFee,
    promoCode: promoOffer?.couponCode || '',
    discountAmount: promoOffer?.discountAmount || 0,
    platformFee,
    estimatedTotal,
    status: overallStatus,
    cancellationRefund: 0,
  };

  // Register PNR in the live PNR lookup & Waiting Hall PNR checker seamlessly
  registerBookedPnrRecord({
    pnr,
    trainNumber: train.trainNumber,
    trainName: train.trainName,
    journeyDate: cleanDate,
    travelClass: clsCode,
    classLabel: pricing.label,
    boardingStation: {
      code: resolvedFrom,
      name: fromName,
      departureTime: train.departureTime,
      platform: String(((Number(train.trainNumber) + 2) % 8) + 1),
    },
    destinationStation: {
      code: resolvedTo,
      name: toName,
      arrivalTime: train.arrivalTime,
      platform: String(((Number(train.trainNumber) + 4) % 8) + 1),
    },
    chartPrepared: overallStatus === 'CONFIRMED',
    passengers: allocated.map((pax, idx) => ({
      number: idx + 1,
      bookingStatus: pax.bookingStatus,
      currentStatus: pax.currentStatus,
      coach: pax.coach,
      berth: pax.berth,
      berthType: pax.berthType,
    })),
    confirmationProbability: overallStatus === 'CONFIRMED' ? 99 : pricing.confirmChance,
  });

  if (userId) {
    await incrementUserUsage(userId, 'bookings');
  }

  await recordRevenueEvent({
    userId,
    userName: cleanPassengers[0].name,
    userEmail: payload.contactEmail,
    eventType: 'TRAIN_COMMISSION',
    grossAmountInr: estimatedTotal,
    creatorEarningInr: platformFee + Math.round(discountedFare * 0.02),
    paymentMethod: 'TRAIN_TICKET',
    description: `Train E-Ticket ${pnr} (${train.trainNumber} · ${clsCode} × ${count})`,
  });

  if (isDbConnected()) {
    const created = await TrainBooking.create(payload);
    return {
      booking: created.toObject(),
      promoOffer,
      storage: 'mongodb',
      isDemo: true,
      dataLabel: 'Demo Ticket (Not IRCTC)',
    };
  }

  const memDoc = {
    ...payload,
    _id: pnr,
    createdAt: new Date().toISOString(),
  };
  memoryTrainBookings.set(pnr, memDoc);
  return {
    booking: memDoc,
    promoOffer,
    storage: 'memory-fallback',
    isDemo: true,
    dataLabel: 'Demo Ticket (Not IRCTC)',
  };
}

export async function listTrainBookings({ clientId, userId = null } = {}) {
  const safeClient = String(clientId || 'guest');
  if (isDbConnected()) {
    const query = userId
      ? { $or: [{ userId }, { clientId: safeClient }] }
      : { clientId: safeClient };
    const rows = await TrainBooking.find(query).sort({ createdAt: -1 }).limit(20).lean();
    return { bookings: rows, isDemo: true, dataLabel: 'Demo data' };
  }

  const rows = [...memoryTrainBookings.values()]
    .filter((b) => (userId && b.userId === userId) || b.clientId === safeClient)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  return { bookings: rows, isDemo: true, dataLabel: 'Demo data' };
}

export async function cancelTrainBooking({ pnr, clientId, userId = null } = {}) {
  const cleanPnr = String(pnr || '').trim();
  let booking = null;

  if (isDbConnected()) {
    booking = await TrainBooking.findOne({ pnr: cleanPnr });
    if (!booking) {
      throw createError(`Train booking with PNR ${cleanPnr} not found.`, 404, 'BOOKING_NOT_FOUND');
    }
    if (
      booking.clientId !== String(clientId || 'guest') &&
      (!userId || booking.userId !== userId)
    ) {
      throw createError('You do not have permission to cancel this ticket.', 403, 'FORBIDDEN');
    }
    if (booking.status === 'CANCELLED') {
      return { booking: booking.toObject(), isDemo: true };
    }
    const feeDeduction = Math.min(booking.estimatedTotal, booking.passengerCount * 120);
    booking.status = 'CANCELLED';
    booking.cancellationRefund = Math.max(0, booking.estimatedTotal - feeDeduction);
    await booking.save();
    return { booking: booking.toObject(), isDemo: true };
  }

  booking = memoryTrainBookings.get(cleanPnr);
  if (!booking) {
    throw createError(`Train booking with PNR ${cleanPnr} not found.`, 404, 'BOOKING_NOT_FOUND');
  }
  if (booking.status === 'CANCELLED') {
    return { booking, isDemo: true };
  }
  const feeDeduction = Math.min(booking.estimatedTotal, booking.passengerCount * 120);
  booking.status = 'CANCELLED';
  booking.cancellationRefund = Math.max(0, booking.estimatedTotal - feeDeduction);
  return { booking, isDemo: true };
}
