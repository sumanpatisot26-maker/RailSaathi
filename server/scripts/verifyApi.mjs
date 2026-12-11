import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../src/app.js';

const server = http.createServer(app);
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}`;

async function req(path, opts = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      'x-client-id': 'api-verify-suite',
      ...(opts.headers || {}),
    },
  });
  const data = await res.json();
  return { status: res.status, headers: res.headers, data };
}

try {
  // 1. Health endpoint
  const health = await req('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.ok, true);
  assert.equal(typeof health.data.demoMode, 'boolean');
  console.log('PASS GET /api/health', health.data.demoMode);

  // 2. Live tracking + short-lived TTL cache check
  for (const tn of ['12952', '12302', '12627', '22436']) {
    const first = await req(`/api/trains/${tn}/live`);
    assert.equal(first.status, 200);
    assert.equal(first.data.trainNumber, tn);
    assert.equal(first.headers.get('x-cache'), 'MISS');

    const second = await req(`/api/trains/${tn}/live`);
    assert.equal(second.status, 200);
    assert.equal(second.headers.get('x-cache'), 'HIT');
  }
  const badTrain = await req('/api/trains/129/live');
  assert.equal(badTrain.status, 400);
  assert.equal(badTrain.data.error, 'INVALID_TRAIN_NUMBER');
  console.log('PASS GET /api/trains/:trainNumber/live (+ TTL cache HIT + validation)');

  // 3. PNR lookup + validation
  const pnrOk = await req('/api/pnr/4218593041');
  assert.equal(pnrOk.status, 200);
  assert.equal(pnrOk.data.pnr, '4218593041');

  const pnrBad = await req('/api/pnr/1234');
  assert.equal(pnrBad.status, 400);
  assert.equal(pnrBad.data.error, 'INVALID_PNR');
  console.log('PASS GET /api/pnr/:pnrNumber (+ validation)');

  // 4. Hotels + unified POST /api/bookings
  const hotels = await req('/api/hotels?station=MMCT');
  assert.equal(hotels.status, 200);
  assert.ok(hotels.data.hotels.length >= 1);

  const hotelBooking = await req('/api/bookings', {
    method: 'POST',
    body: JSON.stringify({
      hotelId: hotels.data.hotels[0].id,
      slotType: '12H_SLOT',
      checkInDate: '2026-12-05',
      checkOutDate: '2026-12-06',
      guests: 1,
      rooms: 1,
      guestName: 'Suman Pati',
      guestPhone: '9876543210',
    }),
  });
  assert.equal(hotelBooking.status, 201);
  assert.equal(hotelBooking.data.bookingKind, 'STAY');

  const trainBooking = await req('/api/bookings', {
    method: 'POST',
    body: JSON.stringify({
      trainNumber: '12952',
      fromCode: 'NDLS',
      toCode: 'MMCT',
      journeyDate: '2026-12-06',
      travelClass: '2A',
      quota: 'GN',
      passengers: [{ name: 'Suman Pati', age: 29, gender: 'Male' }],
      contactPhone: '9876543210',
    }),
  });
  assert.equal(trainBooking.status, 201);
  assert.equal(trainBooking.data.bookingKind, 'TRAIN');
  assert.match(trainBooking.data.booking.pnr, /^\d{10}$/);

  const badBooking = await req('/api/bookings', {
    method: 'POST',
    body: JSON.stringify({ guestName: 'Nobody' }),
  });
  assert.equal(badBooking.status, 400);
  assert.equal(badBooking.data.error, 'INVALID_BOOKING_PAYLOAD');

  console.log('PASS GET /api/hotels + POST /api/bookings (stay + train + 400 validation)');
} finally {
  await new Promise((resolve) => server.close(resolve));
}
