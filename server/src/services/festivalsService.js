import { STATE_FESTIVALS } from './providers/demo/festivalsDemo.js';

function createError(message, statusCode, code) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
}

export function getFestivals({ q = '', region = 'ALL', state = '' } = {}) {
  const query = String(q || '').trim().toLowerCase();
  const safeRegion = String(region || 'ALL').trim();
  const stateFilter = String(state || '').trim().toLowerCase();

  let list = [...STATE_FESTIVALS];

  if (safeRegion !== 'ALL') {
    list = list.filter(
      (f) => f.region.toLowerCase() === safeRegion.toLowerCase()
    );
  }

  if (stateFilter) {
    list = list.filter((f) =>
      f.state.toLowerCase().includes(stateFilter) ||
      stateFilter.includes(f.state.toLowerCase())
    );
  }

  if (query) {
    const tokens = query.split(/\s+/).filter(Boolean);
    list = list.filter((f) => {
      const hay = `${f.state} ${f.region} ${f.festivalName} ${f.highlights} ${f.couponCode} ${f.season} ${f.stationCode}`.toLowerCase();
      return tokens.every((tok) => hay.includes(tok));
    });
  }

  return {
    festivals: list,
    totalCount: list.length,
    catalogSize: STATE_FESTIVALS.length,
    isDemo: true,
    dataLabel: 'Demo Offers',
  };
}

export function getFestivalsForState(stateName) {
  const clean = String(stateName || '').trim().toLowerCase();
  if (!clean) return [];
  return STATE_FESTIVALS.filter(
    (f) =>
      clean.includes(f.state.toLowerCase()) ||
      f.state.toLowerCase().includes(clean)
  );
}

export function validateFestivalPromo({ promoCode, baseAmount }) {
  const code = String(promoCode || '').trim().toUpperCase();
  if (!code) {
    return null;
  }

  const festival = STATE_FESTIVALS.find((f) => f.couponCode === code);
  if (!festival) {
    throw createError(
      `Festival coupon "${code}" is invalid. Pick any code from Festivals & Offers.`,
      400,
      'INVALID_PROMO_CODE'
    );
  }

  const safeBase = Math.max(0, Number(baseAmount) || 0);
  const rawDiscount = Math.round((safeBase * festival.discountPercent) / 100);
  const discountAmount = Math.min(
    festival.maxDiscountInr,
    Math.max(safeBase > 0 ? 1 : 0, rawDiscount),
    safeBase
  );

  return {
    couponCode: festival.couponCode,
    festivalName: festival.festivalName,
    state: festival.state,
    discountPercent: festival.discountPercent,
    discountAmount,
    finalBaseAmount: Math.max(0, safeBase - discountAmount),
  };
}
