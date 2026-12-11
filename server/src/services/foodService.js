import { env } from '../config/env.js';
import { isDbConnected } from '../config/db.js';
import { FoodOrder } from '../models/FoodOrder.js';
import {
  DEMO_FOOD_STATIONS,
  DEMO_RESTAURANTS,
} from './providers/demo/foodDemo.js';
import { getLiveTracking } from './trainService.js';
import { incrementUserUsage } from './authService.js';
import { getUserFeeWaiver, recordRevenueEvent } from './monetizationService.js';
import { validateFestivalPromo } from './festivalsService.js';

const memoryFoodOrders = new Map();

function createError(message, statusCode, code) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
}

export async function getStationsWithFood(trainNumber) {
  void env.foodApiKey;

  const foodStationCodes = new Set(DEMO_RESTAURANTS.map((r) => r.stationCode));
  const cleanTrain = String(trainNumber || '').trim();
  let trainRoute = null;
  if (cleanTrain) {
    try {
      trainRoute = await getLiveTracking(cleanTrain);
    } catch {
      trainRoute = null;
    }
  }

  if (trainRoute) {
    const upcoming = trainRoute.stations
      .filter((s) => s.status !== 'DEPARTED' && foodStationCodes.has(s.code))
      .map((s) => ({
        code: s.code,
        name: s.name,
        expectedArrival: s.actualOrExpectedArrival,
        haltMinutes: s.haltMinutes,
        restaurantCount: DEMO_RESTAURANTS.filter((r) => r.stationCode === s.code)
          .length,
      }));

    if (upcoming.length > 0) {
      return {
        trainNumber: trainRoute.trainNumber,
        trainName: trainRoute.trainName,
        stations: upcoming,
        isDemo: true,
        dataLabel: 'Demo data',
      };
    }
  }

  return {
    trainNumber: cleanTrain || null,
    trainName: trainRoute?.trainName || null,
    stations: DEMO_FOOD_STATIONS.map((s) => ({
      ...s,
      expectedArrival: null,
      haltMinutes: null,
      restaurantCount: DEMO_RESTAURANTS.filter((r) => r.stationCode === s.code)
        .length,
    })),
    isDemo: true,
    dataLabel: 'Demo data',
  };
}

export async function getRestaurantsByStation(stationCode, { vegOnly = false } = {}) {
  void env.foodApiKey;

  const code = String(stationCode || '').trim().toUpperCase();
  const station = DEMO_FOOD_STATIONS.find((s) => s.code === code);
  if (!station) {
    throw createError(
      `No food delivery partners found for station ${code} in demo data.`,
      404,
      'STATION_NOT_FOUND'
    );
  }

  const restaurants = DEMO_RESTAURANTS.filter((r) => r.stationCode === code)
    .filter((r) => (vegOnly ? r.isPureVeg : true))
    .map((r) => ({
      ...r,
      menu: vegOnly ? r.menu.filter((m) => m.isVeg) : r.menu,
    }));

  return {
    station,
    restaurants,
    isDemo: true,
    dataLabel: 'Demo data',
  };
}

export async function placeFoodOrder({
  clientId,
  userId = null,
  pnr = '',
  trainNumber = '',
  stationCode,
  coach,
  seatNumber,
  restaurantId,
  items,
  paymentMode = 'SIMULATED_UPI',
  promoCode = '',
}) {
  const code = String(stationCode || '').trim().toUpperCase();
  const station = DEMO_FOOD_STATIONS.find((s) => s.code === code);
  if (!station) {
    throw createError('Please select a valid delivery station.', 400, 'INVALID_STATION');
  }

  const restaurant = DEMO_RESTAURANTS.find(
    (r) => r.id === restaurantId && r.stationCode === code
  );
  if (!restaurant) {
    throw createError(
      'Selected restaurant was not found at this station.',
      400,
      'INVALID_RESTAURANT'
    );
  }

  const cleanCoach = String(coach || '').trim().toUpperCase();
  const cleanSeat = String(seatNumber || '').trim();
  if (!cleanCoach || !cleanSeat) {
    throw createError(
      'Coach and seat/berth number are required for train delivery.',
      400,
      'MISSING_SEAT_DETAILS'
    );
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw createError('Your cart is empty.', 400, 'EMPTY_CART');
  }

  const normalizedItems = [];
  let subtotal = 0;

  for (const entry of items) {
    const qty = Number(entry.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 20) {
      throw createError('Invalid item quantity.', 400, 'INVALID_QTY');
    }
    const menuItem = restaurant.menu.find((m) => m.id === entry.itemId);
    if (!menuItem) {
      throw createError('Cart contains an unknown menu item.', 400, 'INVALID_MENU_ITEM');
    }
    subtotal += menuItem.price * qty;
    normalizedItems.push({
      itemId: menuItem.id,
      name: menuItem.name,
      qty,
      unitPrice: menuItem.price,
    });
  }

  if (subtotal < restaurant.minOrder) {
    throw createError(
      `Minimum order for ${restaurant.name} is Rs ${restaurant.minOrder}.`,
      400,
      'BELOW_MIN_ORDER'
    );
  }

  const allowedPaymentModes = ['SIMULATED_UPI', 'SIMULATED_CARD', 'COD'];
  const safePaymentMode = allowedPaymentModes.includes(paymentMode)
    ? paymentMode
    : 'SIMULATED_UPI';
  const paymentStatus = safePaymentMode === 'COD' ? 'PENDING' : 'SIMULATED_PAID';
  const isPro = await getUserFeeWaiver(userId);
  const platformFee = isPro ? 0 : 10;
  const promoOffer = validateFestivalPromo({ promoCode, baseAmount: subtotal });
  const discountedSubtotal = promoOffer ? promoOffer.finalBaseAmount : subtotal;
  const totalAmount = discountedSubtotal + restaurant.deliveryFee + platformFee;
  const orderCode = `RSF-${Math.floor(10000 + Math.random() * 90000)}`;

  const orderPayload = {
    orderCode,
    clientId: clientId || 'guest',
    userId,
    pnr: String(pnr || '').trim(),
    trainNumber: String(trainNumber || '').trim(),
    stationCode: station.code,
    stationName: station.name,
    coach: cleanCoach,
    seatNumber: cleanSeat,
    restaurantId: restaurant.id,
    restaurantName: restaurant.name,
    items: normalizedItems,
    subtotal,
    promoCode: promoOffer?.couponCode || '',
    discountAmount: promoOffer?.discountAmount || 0,
    deliveryFee: restaurant.deliveryFee,
    platformFee,
    totalAmount,
    paymentMode: safePaymentMode,
    paymentStatus,
    orderStatus: 'CONFIRMED',
  };

  if (userId) {
    await incrementUserUsage(userId, 'foodOrders');
  }
  await recordRevenueEvent({
    userId,
    eventType: 'FOOD_COMMISSION',
    grossAmountInr: totalAmount,
    creatorEarningInr: platformFee + Math.round(subtotal * 0.05),
    paymentMethod: safePaymentMode,
    description: `Food order ${orderCode} (${station.code})${isPro ? ' · Pro ₹0 fee + 5% partner share' : ' · ₹10 fee + 5% partner share'}`,
  });

  if (isDbConnected()) {
    const created = await FoodOrder.create(orderPayload);
    return {
      order: created.toObject(),
      storage: 'mongodb',
      isDemo: true,
      dataLabel: 'Demo data',
    };
  }

  const memoryOrder = {
    ...orderPayload,
    _id: orderCode,
    createdAt: new Date().toISOString(),
  };
  const existing = memoryFoodOrders.get(orderPayload.clientId) || [];
  existing.unshift(memoryOrder);
  memoryFoodOrders.set(orderPayload.clientId, existing);

  return {
    order: memoryOrder,
    storage: 'memory-fallback',
    isDemo: true,
    dataLabel: 'Demo data',
  };
}

export async function getFoodOrders({ clientId, userId = null }) {
  if (isDbConnected()) {
    const filter = userId
      ? { $or: [{ userId }, { clientId }] }
      : { clientId };
    const orders = await FoodOrder.find(filter).sort({ createdAt: -1 }).limit(20).lean();
    return { orders, storage: 'mongodb' };
  }

  const orders = memoryFoodOrders.get(clientId) || [];
  return { orders, storage: 'memory-fallback' };
}
