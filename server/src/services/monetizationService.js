import { env } from '../config/env.js';
import { isDbConnected } from '../config/db.js';
import { RevenueEvent } from '../models/RevenueEvent.js';
import {
  getMonetizationAccountStats,
  getProfile,
  incrementUserUsage,
  setUserPlan,
} from './authService.js';
import { validateFestivalPromo } from './festivalsService.js';

export const MONETIZATION_PLANS = [
  {
    id: 'FREE',
    name: 'Free Traveller',
    priceInr: 0,
    billingCycle: 'Forever',
    badge: 'Current Starter',
    features: [
      'All 374+ India local & express trains',
      '10-digit PNR status & live map tracking',
      'Standard convenience fee (₹10 Food · ₹20 Stays)',
    ],
  },
  {
    id: 'PRO_MONTHLY',
    name: 'RailSaathi Pro Monthly',
    priceInr: 49,
    billingCycle: 'per month',
    durationDays: 30,
    badge: 'Most Popular',
    features: [
      '₹0 platform fee on all Food & Dormitory bookings',
      'Unlimited AI Voice-Over across all 15 languages',
      'Priority PNR & saved trip alerts + PRO badge',
    ],
  },
  {
    id: 'PRO_YEARLY',
    name: 'RailSaathi Pro Yearly',
    priceInr: 399,
    billingCycle: 'per year',
    durationDays: 365,
    badge: 'Save ₹189/yr',
    features: [
      'All Pro Monthly benefits for 12 full months',
      '₹0 convenience fees on unlimited trips & dorms',
      'Early access to live berth & route upgrades',
    ],
  },
];

const memoryRevenueLedger = [];

function createError(message, statusCode, code) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
}

export function hasLivePaymentGateway() {
  return Boolean(env.razorpayKeyId && env.razorpayKeySecret);
}

export async function recordRevenueEvent({
  userId = null,
  userName = 'Guest Traveller',
  userEmail = '',
  eventType,
  planId = '',
  grossAmountInr = 0,
  creatorEarningInr = 0,
  paymentMethod = 'SIMULATED_UPI',
  description,
}) {
  const safeEarning = Math.max(0, Math.round(Number(creatorEarningInr) || 0));
  const safeGross = Math.max(0, Math.round(Number(grossAmountInr) || 0));
  const transactionId = `RST-${Math.floor(100000 + Math.random() * 900000)}`;
  const live = hasLivePaymentGateway();

  const payload = {
    transactionId,
    userId: userId ? String(userId) : null,
    userName: userName || 'Guest Traveller',
    userEmail: userEmail || '',
    eventType,
    planId,
    grossAmountInr: safeGross,
    creatorEarningInr: safeEarning,
    paymentMethod: live ? 'RAZORPAY_LIVE' : paymentMethod,
    status: live ? 'CAPTURED_LIVE' : 'SETTLED_DEMO',
    description,
  };

  if (isDbConnected()) {
    const created = await RevenueEvent.create(payload);
    return created.toObject();
  }

  const memEvent = {
    ...payload,
    _id: transactionId,
    createdAt: new Date().toISOString(),
  };
  memoryRevenueLedger.unshift(memEvent);
  if (memoryRevenueLedger.length > 200) {
    memoryRevenueLedger.length = 200;
  }
  return memEvent;
}

export async function upgradeUserPlan({
  userId,
  planId,
  paymentMethod = 'SIMULATED_UPI',
  upiId = '',
  promoCode = '',
}) {
  const selectedPlan = MONETIZATION_PLANS.find(
    (p) => p.id === String(planId || '').toUpperCase() && p.priceInr > 0
  );
  if (!selectedPlan) {
    throw createError(
      'Please choose PRO_MONTHLY (₹49) or PRO_YEARLY (₹399).',
      400,
      'INVALID_PLAN'
    );
  }

  const allowedMethods = ['SIMULATED_UPI', 'SIMULATED_CARD', 'RAZORPAY_LIVE'];
  const safeMethod = allowedMethods.includes(paymentMethod)
    ? paymentMethod
    : 'SIMULATED_UPI';

  if (safeMethod === 'SIMULATED_UPI' && upiId && !String(upiId).includes('@')) {
    throw createError(
      'Enter a valid UPI ID (e.g. name@upi) or leave blank for quick demo UPI.',
      400,
      'INVALID_UPI'
    );
  }

  const promoOffer = validateFestivalPromo({
    promoCode,
    baseAmount: selectedPlan.priceInr,
  });
  const paidAmountInr = promoOffer
    ? promoOffer.finalBaseAmount
    : selectedPlan.priceInr;

  const expiresDate = new Date();
  expiresDate.setDate(expiresDate.getDate() + (selectedPlan.durationDays || 30));

  const updatedUser = await setUserPlan(
    userId,
    selectedPlan.id,
    expiresDate.toISOString()
  );

  const transaction = await recordRevenueEvent({
    userId: updatedUser.id,
    userName: updatedUser.name,
    userEmail: updatedUser.email,
    eventType: 'PRO_SUBSCRIPTION',
    planId: selectedPlan.id,
    grossAmountInr: paidAmountInr,
    creatorEarningInr: paidAmountInr,
    paymentMethod: safeMethod,
    description: `${selectedPlan.name} membership (${selectedPlan.billingCycle})${
      promoOffer ? ` · ${promoOffer.couponCode} (-₹${promoOffer.discountAmount})` : ''
    }`,
  });

  const live = hasLivePaymentGateway();
  return {
    user: updatedUser,
    plan: selectedPlan,
    promoOffer,
    paidAmountInr,
    transaction,
    isDemo: !live,
    dataLabel: live ? 'Razorpay Live' : 'Demo Checkout',
  };
}

export async function trackUsageActivity({ userId = null, eventType = 'VOICE_PLAY', label = '' }) {
  const fieldMap = {
    VOICE_PLAY: 'voicePlays',
    TRAIN_SEARCH: 'trainSearches',
    FOOD_ORDER: 'foodOrders',
    STAY_BOOKING: 'stayBookings',
  };
  const field = fieldMap[eventType] || 'voicePlays';

  let user = null;
  if (userId) {
    user = await incrementUserUsage(userId, field);
    if (eventType === 'VOICE_PLAY') {
      await recordRevenueEvent({
        userId: user?.id || userId,
        userName: user?.name || 'Signed-in Traveller',
        userEmail: user?.email || '',
        eventType: 'USAGE_REWARD',
        grossAmountInr: 2,
        creatorEarningInr: 2,
        paymentMethod: 'AD_SUPPORTED_USAGE',
        description: `Sponsored AI Voice-Over usage (${label || 'All Languages'})`,
      });
    }
  }

  return { tracked: true, field, user };
}

export async function getUserFeeWaiver(userId) {
  if (!userId) return false;
  try {
    const user = await getProfile(userId);
    return Boolean(user?.isPro);
  } catch {
    return false;
  }
}

export async function getMonetizationDashboard(userId = null) {
  const accountStats = await getMonetizationAccountStats();

  let currentUser = null;
  if (userId) {
    try {
      currentUser = await getProfile(userId);
    } catch {
      currentUser = null;
    }
  }

  let events = [];
  if (isDbConnected()) {
    events = await RevenueEvent.find({}).sort({ createdAt: -1 }).limit(100).lean();
  } else {
    events = memoryRevenueLedger.slice(0, 100);
  }

  let totalEarningsInr = 0;
  let subscriptionEarningsInr = 0;
  let commissionEarningsInr = 0;
  let usageEarningsInr = 0;

  for (const ev of events) {
    const amt = Number(ev.creatorEarningInr) || 0;
    totalEarningsInr += amt;
    if (ev.eventType === 'PRO_SUBSCRIPTION') {
      subscriptionEarningsInr += amt;
    } else if (
      ev.eventType === 'FOOD_COMMISSION' ||
      ev.eventType === 'STAY_COMMISSION' ||
      ev.eventType === 'TRANSIT_COMMISSION'
    ) {
      commissionEarningsInr += amt;
    } else if (ev.eventType === 'USAGE_REWARD') {
      usageEarningsInr += amt;
    }
  }

  const live = hasLivePaymentGateway();
  return {
    creatorName: env.creatorName,
    gatewayMode: live ? 'LIVE_RAZORPAY' : 'DEMO_CHECKOUT',
    isDemo: !live,
    dataLabel: live ? 'Live Revenue' : 'Demo Checkout & Simulated Ledger',
    plans: MONETIZATION_PLANS,
    currentUser,
    summary: {
      totalEarningsInr,
      subscriptionEarningsInr,
      commissionEarningsInr,
      usageEarningsInr,
      transactionCount: events.length,
      totalUsers: accountStats.totalUsers,
      proUsers: accountStats.proUsers,
    },
    recentTransactions: events.slice(0, 15),
  };
}
