// Comprehensive client-side demo/fallback provider used seamlessly when no live backend
// or external rail/food/hotel API key is configured, or when an upstream gateway fails.

const LS_TRAIN_BOOKINGS = 'railsaathi_demo_train_bookings_v1';
const LS_HOTEL_BOOKINGS = 'railsaathi_demo_hotel_bookings_v1';
const LS_FOOD_ORDERS = 'railsaathi_demo_food_orders_v1';

function readStore(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeStore(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify(list.slice(0, 20)));
  } catch {
    // Ignore quota limit
  }
}

const STATIONS = {
  NDLS: { code: 'NDLS', name: 'New Delhi', state: 'Delhi', lat: 28.6429, lng: 77.2195 },
  MMCT: { code: 'MMCT', name: 'Mumbai Central', state: 'Maharashtra', lat: 18.9696, lng: 72.8194 },
  CSMT: { code: 'CSMT', name: 'C Shivaji Maharaj T', state: 'Maharashtra', lat: 18.9398, lng: 72.8355 },
  HWH: { code: 'HWH', name: 'Howrah Jn', state: 'West Bengal', lat: 22.5839, lng: 88.3426 },
  SBC: { code: 'SBC', name: 'KSR Bengaluru', state: 'Karnataka', lat: 12.9781, lng: 77.5696 },
  BSB: { code: 'BSB', name: 'Varanasi Jn', state: 'Uttar Pradesh', lat: 25.3267, lng: 82.9862 },
  ADI: { code: 'ADI', name: 'Ahmedabad Jn', state: 'Gujarat', lat: 23.0268, lng: 72.6009 },
  VSKP: { code: 'VSKP', name: 'Visakhapatnam Jn', state: 'Andhra Pradesh', lat: 17.7217, lng: 83.2897 },
  BZA: { code: 'BZA', name: 'Vijayawada Jn', state: 'Andhra Pradesh', lat: 16.5186, lng: 80.6199 },
  SC: { code: 'SC', name: 'Secunderabad Jn', state: 'Telangana', lat: 17.4344, lng: 78.5013 },
  PURI: { code: 'PURI', name: 'Puri', state: 'Odisha', lat: 19.8077, lng: 85.8371 },
  BBS: { code: 'BBS', name: 'Bhubaneswar', state: 'Odisha', lat: 20.2669, lng: 85.8434 },
  PNBE: { code: 'PNBE', name: 'Patna Jn', state: 'Bihar', lat: 25.6039, lng: 85.1376 },
  JP: { code: 'JP', name: 'Jaipur Jn', state: 'Rajasthan', lat: 26.9196, lng: 75.7878 },
  MAS: { code: 'MAS', name: 'MGR Chennai Central', state: 'Tamil Nadu', lat: 13.0827, lng: 80.2755 },
};

const DEMO_TRAINS = [
  { trainNumber: '12952', trainName: 'Mumbai Tejas Rajdhani Express', type: 'Rajdhani', from: STATIONS.NDLS, to: STATIONS.MMCT, via: ['KOTA', 'RTM', 'BRC', 'ST'], departureTime: '16:55', arrivalTime: '08:35', duration: '15h 40m', distanceKm: 1386, runsOn: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], classes: ['1A', '2A', '3A'] },
  { trainNumber: '12302', trainName: 'Howrah Rajdhani Express (Via Gaya)', type: 'Rajdhani', from: STATIONS.NDLS, to: STATIONS.HWH, via: ['CNB', 'PRYJ', 'DDU', 'DHN'], departureTime: '16:50', arrivalTime: '09:55', duration: '17h 05m', distanceKm: 1451, runsOn: ['Mon', 'Tue', 'Wed', 'Thu', 'Sat', 'Sun'], classes: ['1A', '2A', '3A'] },
  { trainNumber: '12627', trainName: 'Karnataka Express', type: 'Superfast', from: STATIONS.SBC, to: STATIONS.NDLS, via: ['SC', 'NGP', 'BPL'], departureTime: '19:20', arrivalTime: '09:00', duration: '37h 40m', distanceKm: 2410, runsOn: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], classes: ['1A', '2A', '3A', 'SL'] },
  { trainNumber: '22436', trainName: 'Varanasi Vande Bharat Express', type: 'Vande Bharat', from: STATIONS.NDLS, to: STATIONS.BSB, via: ['CNB', 'PRYJ'], departureTime: '06:00', arrivalTime: '14:00', duration: '08h 00m', distanceKm: 759, runsOn: ['Mon', 'Tue', 'Wed', 'Fri', 'Sat', 'Sun'], classes: ['EC', 'CC'] },
  { trainNumber: '12860', trainName: 'Gitanjali Express', type: 'Superfast', from: STATIONS.HWH, to: STATIONS.CSMT, via: ['BSP', 'NGP', 'PUNE'], departureTime: '14:05', arrivalTime: '21:20', duration: '31h 15m', distanceKm: 1968, runsOn: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], classes: ['2A', '3A', '3E', 'SL'] },
  { trainNumber: '12009', trainName: 'Mumbai Central - Ahmedabad Shatabdi Express', type: 'Shatabdi', from: STATIONS.MMCT, to: STATIONS.ADI, via: ['ST', 'BRC'], departureTime: '06:20', arrivalTime: '12:45', duration: '06h 25m', distanceKm: 491, runsOn: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], classes: ['EC', 'CC'] },
  { trainNumber: '20833', trainName: 'Visakhapatnam - Secunderabad Vande Bharat', type: 'Vande Bharat', from: STATIONS.VSKP, to: STATIONS.SC, via: ['BZA'], departureTime: '05:45', arrivalTime: '14:15', duration: '08h 30m', distanceKm: 698, runsOn: ['Mon', 'Tue', 'Thu', 'Fri', 'Sat', 'Sun'], classes: ['EC', 'CC'] },
  { trainNumber: '12309', trainName: 'Rajendra Nagar - New Delhi Tejas Rajdhani', type: 'Rajdhani', from: STATIONS.PNBE, to: STATIONS.NDLS, via: ['PRYJ', 'CNB'], departureTime: '19:10', arrivalTime: '07:40', duration: '12h 30m', distanceKm: 998, runsOn: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], classes: ['1A', '2A', '3A'] },
];

const DEMO_PNR_RECORDS = {
  '4218593041': {
    pnr: '4218593041',
    trainNumber: '12952',
    trainName: 'Mumbai Tejas Rajdhani Express',
    journeyDate: '2026-12-04',
    travelClass: '2A',
    classLabel: 'AC 2 Tier (2A)',
    boardingStation: { code: 'NDLS', name: 'New Delhi', departureTime: '16:55', platform: '3' },
    destinationStation: { code: 'MMCT', name: 'Mumbai Central', arrivalTime: '08:35', platform: '2' },
    chartPrepared: true,
    passengers: [
      { number: 1, bookingStatus: 'CNF / A2 / 21 (LB)', currentStatus: 'CNF / A2 / 21 (LB)', coach: 'A2', berth: 21, berthType: 'LB' },
      { number: 2, bookingStatus: 'CNF / A2 / 22 (UB)', currentStatus: 'CNF / A2 / 22 (UB)', coach: 'A2', berth: 22, berthType: 'UB' },
    ],
    confirmationProbability: 99,
  },
  '6503184920': {
    pnr: '6503184920',
    trainNumber: '12302',
    trainName: 'Howrah Rajdhani Express (Via Gaya)',
    journeyDate: '2026-12-05',
    travelClass: '3A',
    classLabel: 'AC 3 Tier (3A)',
    boardingStation: { code: 'NDLS', name: 'New Delhi', departureTime: '16:50', platform: '1' },
    destinationStation: { code: 'HWH', name: 'Howrah Jn', arrivalTime: '09:55', platform: '9' },
    chartPrepared: false,
    passengers: [
      { number: 1, bookingStatus: 'RAC / 14', currentStatus: 'RAC / 6', coach: 'B3', berth: 39, berthType: 'SL' },
    ],
    confirmationProbability: 88,
  },
  '8194027563': {
    pnr: '8194027563',
    trainNumber: '12627',
    trainName: 'Karnataka Express',
    journeyDate: '2026-12-06',
    travelClass: 'SL',
    classLabel: 'Sleeper Class (SL)',
    boardingStation: { code: 'SBC', name: 'KSR Bengaluru', departureTime: '19:20', platform: '2' },
    destinationStation: { code: 'NDLS', name: 'New Delhi', arrivalTime: '09:00', platform: '4' },
    chartPrepared: false,
    passengers: [
      { number: 1, bookingStatus: 'WL / 18', currentStatus: 'WL / 7', coach: 'S5', berth: 50, berthType: 'MB' },
    ],
    confirmationProbability: 67,
  },
  '2947105832': {
    pnr: '2947105832',
    trainNumber: '22436',
    trainName: 'Varanasi Vande Bharat Express',
    journeyDate: '2026-12-04',
    travelClass: 'CC',
    classLabel: 'AC Chair Car (CC)',
    boardingStation: { code: 'NDLS', name: 'New Delhi', departureTime: '06:00', platform: '16' },
    destinationStation: { code: 'BSB', name: 'Varanasi Jn', arrivalTime: '14:00', platform: '1' },
    chartPrepared: true,
    passengers: [
      { number: 1, bookingStatus: 'CNF / C3 / 45 (WS)', currentStatus: 'CNF / C3 / 45 (WS)', coach: 'C3', berth: 45, berthType: 'WS' },
    ],
    confirmationProbability: 99,
  },
};

function buildTracking(train) {
  const f = train.from || STATIONS.NDLS;
  const t = train.to || STATIONS.MMCT;
  const midLat = Number((((f.lat || 23.0) + (t.lat || 21.0)) / 2).toFixed(2));
  const midLng = Number((((f.lng || 77.0) + (t.lng || 78.0)) / 2).toFixed(2));
  return {
    trainNumber: train.trainNumber,
    trainName: train.trainName,
    type: train.type || 'Express',
    runDate: new Date().toISOString().slice(0, 10),
    delayMinutes: train.trainNumber === '12627' ? 12 : 0,
    currentStatusSummary: `Running On Time · ${f.name} → ${t.name}`,
    currentLocation: `En route between ${f.name} (${f.code}) & ${t.name} (${t.code})`,
    currentCoords: { lat: midLat, lng: midLng },
    averageSpeedKmph: train.type === 'Vande Bharat' || train.type === 'Rajdhani' ? 115 : 74,
    previousStation: { code: f.code, name: f.name },
    nextStation: { code: t.code, name: t.name },
    stations: [
      { sequence: 1, code: f.code, name: f.name, day: 1, distanceKm: 0, platform: '3', scheduledArrival: '--', actualOrExpectedArrival: '--', scheduledDeparture: train.departureTime, actualOrExpectedDeparture: train.departureTime, haltMinutes: 0, delayMinutes: 0, status: 'DEPARTED', lat: f.lat || 28.64, lng: f.lng || 77.21 },
      { sequence: 2, code: 'MID', name: `${f.name.split(' ')[0]}–${t.name.split(' ')[0]} Mid Jn`, day: 1, distanceKm: Math.round((train.distanceKm || 600) * 0.5), platform: '1', scheduledArrival: '12:15', actualOrExpectedArrival: '12:15', scheduledDeparture: '12:20', actualOrExpectedDeparture: '12:20', haltMinutes: 5, delayMinutes: 0, status: 'UPCOMING', lat: midLat, lng: midLng },
      { sequence: 3, code: t.code, name: t.name, day: 1, distanceKm: train.distanceKm || 600, platform: '2', scheduledArrival: train.arrivalTime, actualOrExpectedArrival: train.arrivalTime, scheduledDeparture: '--', actualOrExpectedDeparture: '--', haltMinutes: 0, delayMinutes: 0, status: 'UPCOMING', lat: t.lat || 18.96, lng: t.lng || 72.82 },
    ],
    isDemo: true,
    dataLabel: 'Demo data (Client fallback)',
    updatedAt: new Date().toISOString(),
  };
}

function buildCoachLayoutFallback(queryStr) {
  const qs = new URLSearchParams(queryStr || '');
  const travelClass = String(qs.get('class') || '2A').toUpperCase();
  const berthRaw = qs.get('berth');
  const parsedBerth = berthRaw ? Number(berthRaw) : null;
  const labels = { LB: 'Lower Berth', MB: 'Middle Berth', UB: 'Upper Berth', SL: 'Side Lower', SU: 'Side Upper', WS: 'Window Side', MS: 'Middle Seat', AS: 'Aisle Seat' };
  const isChair = travelClass === 'CC' || travelClass === 'EC' || travelClass === '2S';
  const totalBerths = isChair ? 75 : travelClass === '2A' ? 48 : 72;
  const defaultCoach = travelClass === '2A' ? 'A2' : travelClass === '3A' ? 'B4' : travelClass === 'CC' ? 'C3' : 'S5';
  const coachCode = String(qs.get('coach') || defaultCoach).toUpperCase();

  let bays = [];
  if (isChair) {
    let cursor = 1;
    for (let r = 1; r <= 15; r += 1) {
      bays.push({
        bayNumber: r,
        left: ['WS', 'MS', 'AS'].map((c) => ({ number: cursor++, code: c, label: labels[c], group: 'left', bayNumber: r })),
        right: ['AS', 'WS'].map((c) => ({ number: cursor++, code: c, label: labels[c], group: 'right', bayNumber: r })),
      });
    }
  } else {
    const mainCodes = travelClass === '2A' ? ['LB', 'UB'] : ['LB', 'MB', 'UB'];
    const bayCount = travelClass === '2A' ? 8 : 9;
    let cursor = 1;
    for (let b = 1; b <= bayCount; b += 1) {
      bays.push({
        bayNumber: b,
        mainLeft: mainCodes.map((c) => ({ number: cursor++, code: c, label: labels[c], group: 'main', bayNumber: b })),
        mainRight: mainCodes.map((c) => ({ number: cursor++, code: c, label: labels[c], group: 'main', bayNumber: b })),
        side: ['SL', 'SU'].map((c) => ({ number: cursor++, code: c, label: labels[c], group: 'side', bayNumber: b })),
      });
    }
  }

  let highlightedSeat = null;
  if (parsedBerth) {
    for (const b of bays) {
      const seats = isChair ? [...b.left, ...b.right] : [...b.mainLeft, ...b.mainRight, ...b.side];
      const found = seats.find((s) => s.number === parsedBerth);
      if (found) {
        highlightedSeat = found;
        break;
      }
    }
  }

  return { travelClass, classLabel: `${travelClass} Class`, coachCode, layoutType: isChair ? 'chair' : 'sleeper', totalBerths, bays, highlightedSeat, isDemo: true, dataLabel: 'Demo data (Client fallback)' };
}

const DEMO_FOOD_STATIONS = [
  { code: 'NAD', name: 'Nagda Jn', expectedArrival: '22:18', haltMinutes: 2, restaurantCount: 1 },
  { code: 'RTM', name: 'Ratlam Jn', expectedArrival: '00:25', haltMinutes: 3, restaurantCount: 1 },
  { code: 'BRC', name: 'Vadodara Jn', expectedArrival: '03:41', haltMinutes: 10, restaurantCount: 1 },
];

const DEMO_FOOD_RESTAURANTS = {
  NAD: [{ id: 'rest-nad-malwa', stationCode: 'NAD', name: 'Malwa Rasoi Express', cuisine: 'North Indian · Thalis', rating: 4.4, isPureVeg: true, minOrder: 120, deliveryFee: 20, cutoffMinutes: 25, menu: [{ id: 'nad-1', name: 'Maharaja Veg Thali', description: 'Dal tadka, paneer butter masala, 3 rotis, jeera rice', price: 220, isVeg: true, tag: 'Bestseller' }, { id: 'nad-3', name: 'Masala Chai Flask (2 Cups)', description: 'Fresh ginger-cardamom chai', price: 60, isVeg: true, tag: 'Quick' }] }],
  RTM: [{ id: 'rest-rtm-zaika', stationCode: 'RTM', name: 'Ratlami Zaika Kitchen', cuisine: 'Snacks · Biryani', rating: 4.5, isPureVeg: false, minOrder: 150, deliveryFee: 25, cutoffMinutes: 30, menu: [{ id: 'rtm-1', name: 'Ratlami Sev & Poha Box', description: 'Classic Indore-style poha', price: 130, isVeg: true, tag: 'Local Hit' }] }],
  BRC: [{ id: 'rest-brc-saffron', stationCode: 'BRC', name: 'Saffron Platform Bites', cuisine: 'Gujarati · Bowls', rating: 4.6, isPureVeg: true, minOrder: 140, deliveryFee: 20, cutoffMinutes: 20, menu: [{ id: 'brc-1', name: 'Kathiyawadi Deluxe Meal', description: 'Sev tamatar, bhakhri, khichdi, buttermilk', price: 210, isVeg: true, tag: 'Chef Special' }] }],
};

const DEMO_STAYS = [
  { id: 'wh-ac-ndls', stayType: 'WAITING_HALL', hallClass: 'AC', stationCode: 'NDLS', name: 'New Delhi AC Executive Waiting Hall', area: 'Platform 1 Upper-Class Concourse', phone: '+91-1800-11-2102', pricePerNight: 50, slotPrice12h: 50, rating: 4.5, reviewCount: 238, distanceKm: 0.1, distanceNote: 'Free with valid AC PNR · ₹50/pax SL Upgrade', roomType: 'AC Lounge Seating', amenities: ['AC Hall', 'Free with AC PNR', 'Charging Points'], tag: 'AC Waiting Hall' },
  { id: 'wh-sl-ndls', stayType: 'WAITING_HALL', hallClass: 'SLEEPER', stationCode: 'NDLS', name: 'New Delhi Sleeper Class Waiting Hall', area: 'Main Concourse Hall', phone: '+91-1800-11-3102', pricePerNight: 0, slotPrice12h: 0, rating: 4.1, reviewCount: 376, distanceKm: 0.1, distanceNote: 'Free Entry with Valid Sleeper or AC PNR', roomType: 'Sleeper Class Seating', amenities: ['Free with PNR', 'Drinking Water'], tag: 'Sleeper Waiting Hall' },
  { id: 'htl-mmct-1', stayType: 'HOTEL', stationCode: 'MMCT', name: 'Central Comfort Residency', area: 'Opp. Mumbai Central Exit', phone: '+91-22-4001-1122', pricePerNight: 2299, slotPrice12h: 1399, rating: 4.4, reviewCount: 310, distanceKm: 0.2, distanceNote: '2 min walk from station', roomType: 'Deluxe AC Room', amenities: ['AC Room', 'Wi-Fi', '24h Check-in'], tag: 'Top Rated' },
  { id: 'drm-mmct-1', stayType: 'DORMITORY', stationCode: 'MMCT', name: 'MMCT IRCTC-Style Retiring Dormitory', area: 'Platform 1 Mezzanine', phone: '+91-22-4001-2233', pricePerNight: 350, slotPrice12h: 210, rating: 4.2, reviewCount: 195, distanceKm: 0.1, distanceNote: 'Inside Station Premises', roomType: 'AC Single Pod Bed', amenities: ['AC Pod', 'Locker', 'Clean Washroom'], tag: 'Inside Station' },
];

export function resolveClientDemoFallback(path, options = {}) {
  const [cleanPath, queryStr = ''] = String(path || '').split('?');
  const method = String(options.method || 'GET').toUpperCase();
  const qs = new URLSearchParams(queryStr);
  const body = (() => {
    try { return options.body ? JSON.parse(options.body) : {}; } catch { return {}; }
  })();

  if (method === 'GET') {
    const trackMatch = cleanPath.match(/^\/api\/trains\/(\d{5})\/(tracking|live|route)$/);
    if (trackMatch) {
      const tn = trackMatch[1];
      const found = DEMO_TRAINS.find((t) => t.trainNumber === tn) || {
        trainNumber: tn,
        trainName: `Indian Railways Express (${tn})`,
        type: 'Express',
        from: STATIONS.NDLS,
        to: STATIONS.MMCT,
        departureTime: '08:15',
        arrivalTime: '20:45',
        distanceKm: 720,
      };
      return buildTracking(found);
    }

    const pnrMatch = cleanPath.match(/^\/api\/pnr\/(\d{10})$/);
    if (pnrMatch) {
      const pnr = pnrMatch[1];
      const stored = readStore(LS_TRAIN_BOOKINGS).find((b) => b.pnr === pnr);
      if (stored) {
        return {
          pnr,
          trainNumber: stored.trainNumber,
          trainName: stored.trainName,
          journeyDate: stored.journeyDate,
          travelClass: stored.travelClass,
          classLabel: stored.classLabel,
          boardingStation: { code: stored.fromCode, name: stored.fromName, departureTime: stored.departureTime, platform: '2' },
          destinationStation: { code: stored.toCode, name: stored.toName, arrivalTime: stored.arrivalTime, platform: '4' },
          chartPrepared: true,
          passengers: stored.passengers,
          confirmationProbability: 99,
          isDemo: true,
          dataLabel: 'Demo Ticket (Client fallback)',
        };
      }
      if (DEMO_PNR_RECORDS[pnr]) {
        return { ...DEMO_PNR_RECORDS[pnr], isDemo: true, dataLabel: 'Demo data (Client fallback)' };
      }
    }

    if (cleanPath === '/api/trains/search') {
      const q = (qs.get('q') || '').toLowerCase();
      const filtered = q
        ? DEMO_TRAINS.filter((t) => `${t.trainNumber} ${t.trainName} ${t.type} ${t.from.code} ${t.from.name} ${t.to.code} ${t.to.name}`.toLowerCase().includes(q))
        : DEMO_TRAINS;
      return { trains: filtered, totalCount: filtered.length, catalogSize: 374, isDemo: true, dataLabel: 'Demo data (Client fallback)' };
    }

    if (cleanPath === '/api/trains/coach-layout') {
      return buildCoachLayoutFallback(queryStr);
    }

    if (cleanPath === '/api/trains/book/stations') {
      return {
        stations: Object.values(STATIONS),
        quotas: [
          { code: 'GN', label: 'General (GN)' },
          { code: 'TQ', label: 'Tatkal (TQ)' },
          { code: 'PT', label: 'Premium Tatkal (PT)' },
          { code: 'LD', label: 'Ladies Quota (LD)' },
          { code: 'SS', label: 'Senior Citizen (SS)' },
        ],
        isDemo: true,
      };
    }

    if (cleanPath === '/api/trains/book/search') {
      const f = (qs.get('from') || '').toLowerCase();
      const t = (qs.get('to') || '').toLowerCase();
      const q = (qs.get('q') || '').toLowerCase();
      const quota = (qs.get('quota') || 'GN').toUpperCase();
      const mult = quota === 'TQ' ? 1.3 : quota === 'PT' ? 1.45 : 1.0;
      const list = DEMO_TRAINS.filter((tr) => {
        if (f && !`${tr.from.code} ${tr.from.name}`.toLowerCase().includes(f)) return false;
        if (t && !`${tr.to.code} ${tr.to.name}`.toLowerCase().includes(t)) return false;
        if (q && !`${tr.trainNumber} ${tr.trainName}`.toLowerCase().includes(q)) return false;
        return true;
      }).map((tr) => ({
        ...tr,
        classAvailability: (tr.classes || ['3A', 'SL']).map((c, idx) => {
          const base = c === '1A' ? 4200 : c === '2A' ? 2550 : c === '3A' ? 1780 : c === 'EC' ? 2650 : c === 'CC' ? 1420 : 540;
          return { code: c, label: `${c} Class`, fareInr: Math.round(base * mult), isAc: c !== 'SL' && c !== '2S', statusCode: 'AVL', statusText: `AVL ${24 + idx * 6}` };
        }),
      }));
      return { trains: list, totalCount: list.length, isDemo: true, dataLabel: 'Demo data (Client fallback)' };
    }

    if (cleanPath === '/api/trains/bookings') {
      return { bookings: readStore(LS_TRAIN_BOOKINGS), isDemo: true };
    }

    if (cleanPath === '/api/food/stations') {
      return { stations: DEMO_FOOD_STATIONS, trainName: 'Mumbai Tejas Rajdhani Express', isDemo: true };
    }

    const restMatch = cleanPath.match(/^\/api\/food\/stations\/([A-Za-z]+)\/restaurants$/);
    if (restMatch) {
      const code = restMatch[1].toUpperCase();
      return { restaurants: DEMO_FOOD_RESTAURANTS[code] || DEMO_FOOD_RESTAURANTS.NAD, isDemo: true };
    }

    if (cleanPath === '/api/food/orders') {
      return { orders: readStore(LS_FOOD_ORDERS), isDemo: true };
    }

    if (cleanPath === '/api/hotels/stations') {
      return {
        stations: [
          { code: 'MMCT', name: 'Mumbai Central' },
          { code: 'NDLS', name: 'New Delhi' },
          { code: 'HWH', name: 'Howrah Jn' },
          { code: 'VSKP', name: 'Visakhapatnam Jn' },
        ],
        isDemo: true,
      };
    }

    if (cleanPath === '/api/hotels') {
      const st = (qs.get('station') || 'MMCT').toUpperCase();
      const stayType = (qs.get('stayType') || 'ALL').toUpperCase();
      const hotels = DEMO_STAYS.filter((h) => (stayType === 'ALL' || h.stayType === stayType) && (h.stationCode === st || st === 'NDLS' || h.stayType === 'WAITING_HALL'));
      return { station: { code: st, name: STATIONS[st]?.name || st }, hotels, isDemo: true, dataLabel: 'Demo data (Client fallback)' };
    }

    if (cleanPath === '/api/hotels/waiting-hall/check-pnr') {
      const pnr = (qs.get('pnr') || '').replace(/\D/g, '').slice(0, 10);
      if (/^\d{10}$/.test(pnr)) {
        const stored = readStore(LS_TRAIN_BOOKINGS).find((b) => b.pnr === pnr);
        const rec = stored || DEMO_PNR_RECORDS[pnr];
        const cls = rec?.travelClass || 'SL';
        const isAc = ['1A', '2A', '3A', '3E', 'EC', 'CC', 'EV'].includes(cls);
        return { pnr, trainName: rec?.trainName || 'Demo PNR Verification', travelClass: cls, classLabel: rec?.classLabel || cls, isAcEligible: isAc, acPassPricePerGuest: isAc ? 0 : 50, sleeperPassPricePerGuest: 0, isDemo: true };
      }
    }

    if (cleanPath === '/api/hotels/bookings') {
      return { bookings: readStore(LS_HOTEL_BOOKINGS), isDemo: true };
    }

    if (cleanPath === '/api/searches/recent') {
      return { items: [] };
    }

    if (cleanPath === '/api/emergency/stations') {
      return {
        stations: [{ code: 'NDLS', name: 'New Delhi' }, { code: 'MMCT', name: 'Mumbai Central' }, { code: 'VSKP', name: 'Visakhapatnam Jn' }],
        helplines: [{ id: 'nat-112', number: '112', title: 'National Emergency', description: 'Police, Fire & Ambulance' }, { id: 'nat-139', number: '139', title: 'RailMadad', description: 'Railway Helpline' }],
        isDemo: true,
      };
    }

    if (cleanPath === '/api/emergency/centers') {
      return {
        station: { code: 'NDLS', name: 'New Delhi' },
        centers: [{ id: 'emg-1', category: 'MEDICAL', name: 'Northern Railway Central Hospital', distanceKm: 0.6, phone: '139', address: 'Basant Lane, New Delhi', openHours: '24×7 Emergency' }],
        isDemo: true,
      };
    }
  }

  // Demo POST form submissions fallback cleanly when running without backend
  if (method === 'POST') {
    if (cleanPath === '/api/trains/bookings') {
      const tr = DEMO_TRAINS.find((t) => t.trainNumber === body.trainNumber) || DEMO_TRAINS[0];
      const pnr = String(Math.floor(1000000000 + Math.random() * 8999999999));
      const paxList = (body.passengers || [{ name: 'Demo Passenger', age: 28, gender: 'Male' }]).map((p, idx) => ({
        ...p,
        coach: body.travelClass === 'SL' ? 'S4' : 'B2',
        berth: 21 + idx,
        berthType: 'LB',
        bookingStatus: `CNF / ${body.travelClass === 'SL' ? 'S4' : 'B2'} / ${21 + idx} (LB)`,
        currentStatus: `CNF / ${body.travelClass === 'SL' ? 'S4' : 'B2'} / ${21 + idx} (LB)`,
      }));
      const booking = {
        pnr,
        bookingCode: `RST-${Math.floor(10000 + Math.random() * 90000)}`,
        trainNumber: tr.trainNumber,
        trainName: tr.trainName,
        fromCode: body.fromCode || tr.from.code,
        fromName: tr.from.name,
        toCode: body.toCode || tr.to.code,
        toName: tr.to.name,
        departureTime: tr.departureTime,
        arrivalTime: tr.arrivalTime,
        journeyDate: body.journeyDate || new Date().toISOString().slice(0, 10),
        travelClass: body.travelClass || '3A',
        classLabel: `${body.travelClass || '3A'} Class`,
        quota: body.quota || 'GN',
        quotaLabel: `${body.quota || 'GN'} Quota`,
        passengers: paxList,
        passengerCount: paxList.length,
        estimatedTotal: paxList.length * 1450,
        discountAmount: 0,
        status: 'CONFIRMED',
        isDemo: true,
      };
      const existing = readStore(LS_TRAIN_BOOKINGS);
      writeStore(LS_TRAIN_BOOKINGS, [booking, ...existing]);
      return { booking, isDemo: true, dataLabel: 'Demo Ticket (Client fallback)' };
    }

    if (cleanPath === '/api/hotels/bookings') {
      const stay = DEMO_STAYS.find((h) => h.id === body.hotelId) || DEMO_STAYS[0];
      const booking = {
        bookingCode: `RSH-${Math.floor(10000 + Math.random() * 90000)}`,
        hotelId: stay.id,
        hotelName: stay.name,
        hotelPhone: stay.phone,
        stayType: stay.stayType,
        hallClass: stay.hallClass || '',
        stationCode: stay.stationCode,
        stationName: STATIONS[stay.stationCode]?.name || stay.stationCode,
        slotType: body.slotType || 'NIGHT',
        pnr: body.pnr || '',
        checkInDate: body.checkInDate || new Date().toISOString().slice(0, 10),
        checkOutDate: body.checkOutDate || new Date().toISOString().slice(0, 10),
        guestName: body.guestName || 'Guest',
        estimatedTotal: stay.stayType === 'WAITING_HALL' ? 0 : stay.pricePerNight,
        status: 'CONFIRMED',
        isDemo: true,
      };
      const existing = readStore(LS_HOTEL_BOOKINGS);
      writeStore(LS_HOTEL_BOOKINGS, [booking, ...existing]);
      return { booking, isDemo: true, dataLabel: 'Demo Booking (Client fallback)' };
    }

    if (cleanPath === '/api/food/orders') {
      const order = {
        orderCode: `RSF-${Math.floor(10000 + Math.random() * 90000)}`,
        restaurantName: 'RailSaathi Partner Kitchen',
        stationCode: body.stationCode || 'NAD',
        coach: body.coach || 'A2',
        seatNumber: body.seatNumber || '21',
        totalAmount: 240,
        status: 'CONFIRMED',
        isDemo: true,
      };
      const existing = readStore(LS_FOOD_ORDERS);
      writeStore(LS_FOOD_ORDERS, [order, ...existing]);
      return { order, isDemo: true, dataLabel: 'Demo Order (Client fallback)' };
    }
  }

  return null;
}
