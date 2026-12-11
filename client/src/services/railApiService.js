import { apiRequest } from '../api/apiClient';
import { API_BASE_URL, ENABLE_DEMO_FALLBACK } from '../config/env';

// Clean, swappable feature service layer backed by VITE_API_BASE_URL + demo fallbacks.
// Future real IRCTC/partner API integrations can swap backend routes without editing UI components.

export const serviceConfig = {
  apiBaseUrl: API_BASE_URL || '(same-origin / Vite proxy)',
  demoFallbackEnabled: ENABLE_DEMO_FALLBACK,
};

export const pnrService = {
  getStatus: (pnr) => apiRequest(`/api/pnr/${encodeURIComponent(pnr)}`),
};

export const trainService = {
  search: (q = '', limit = 25) =>
    apiRequest(`/api/trains/search?q=${encodeURIComponent(q)}&limit=${limit}`),
  getLiveTracking: (trainNumber, date) =>
    apiRequest(
      `/api/trains/${encodeURIComponent(trainNumber)}/live${
        date ? `?date=${encodeURIComponent(date)}` : ''
      }`
    ),
  getRouteMap: (trainNumber) =>
    apiRequest(`/api/trains/${encodeURIComponent(trainNumber)}/route`),
  getCoachLayout: ({ travelClass = '2A', coach = '', berth = '' }) => {
    const qs = new URLSearchParams({ class: travelClass, coach });
    if (berth !== '') qs.set('berth', berth);
    return apiRequest(`/api/trains/coach-layout?${qs.toString()}`);
  },
};

export const trainBookingService = {
  getStations: () => apiRequest('/api/trains/book/stations'),
  searchBookable: (params) =>
    apiRequest(`/api/trains/book/search?${new URLSearchParams(params).toString()}`),
  listBookings: () => apiRequest('/api/trains/bookings'),
  createBooking: (payload) =>
    apiRequest('/api/trains/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  cancelBooking: (pnr) =>
    apiRequest(`/api/trains/bookings/${encodeURIComponent(pnr)}/cancel`, {
      method: 'POST',
    }),
};

export const hotelService = {
  getStations: () => apiRequest('/api/hotels/stations'),
  listStays: (params) =>
    apiRequest(`/api/hotels?${new URLSearchParams(params).toString()}`),
  checkWaitingHallPnr: (pnr) =>
    apiRequest(`/api/hotels/waiting-hall/check-pnr?pnr=${encodeURIComponent(pnr)}`),
  listBookings: () => apiRequest('/api/hotels/bookings'),
  createBooking: (payload) =>
    apiRequest('/api/hotels/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export const foodService = {
  getStations: (trainNumber = '') =>
    apiRequest(
      `/api/food/stations${
        trainNumber ? `?trainNumber=${encodeURIComponent(trainNumber)}` : ''
      }`
    ),
  getRestaurants: (stationCode, vegOnly = false) =>
    apiRequest(
      `/api/food/stations/${encodeURIComponent(stationCode)}/restaurants?vegOnly=${vegOnly}`
    ),
  listOrders: () => apiRequest('/api/food/orders'),
  placeOrder: (payload) =>
    apiRequest('/api/food/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
