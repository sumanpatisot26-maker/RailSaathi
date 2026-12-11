const BERTH_LABELS = {
  LB: 'Lower Berth',
  MB: 'Middle Berth',
  UB: 'Upper Berth',
  SL: 'Side Lower',
  SU: 'Side Upper',
  WS: 'Window Side',
  MS: 'Middle Seat',
  AS: 'Aisle Seat',
};

const COACH_CONFIGS = {
  '2A': {
    travelClass: '2A',
    classLabel: 'AC 2 Tier (2A)',
    defaultCoach: 'A2',
    layoutType: 'sleeper',
    totalBerths: 48,
    baysCount: 8,
    perBay: 6,
    mainLeftCodes: ['LB', 'UB'],
    mainRightCodes: ['LB', 'UB'],
    sideCodes: ['SL', 'SU'],
  },
  '3A': {
    travelClass: '3A',
    classLabel: 'AC 3 Tier (3A)',
    defaultCoach: 'B4',
    layoutType: 'sleeper',
    totalBerths: 72,
    baysCount: 9,
    perBay: 8,
    mainLeftCodes: ['LB', 'MB', 'UB'],
    mainRightCodes: ['LB', 'MB', 'UB'],
    sideCodes: ['SL', 'SU'],
  },
  SL: {
    travelClass: 'SL',
    classLabel: 'Sleeper (SL)',
    defaultCoach: 'S5',
    layoutType: 'sleeper',
    totalBerths: 72,
    baysCount: 9,
    perBay: 8,
    mainLeftCodes: ['LB', 'MB', 'UB'],
    mainRightCodes: ['LB', 'MB', 'UB'],
    sideCodes: ['SL', 'SU'],
  },
  CC: {
    travelClass: 'CC',
    classLabel: 'AC Chair Car (CC)',
    defaultCoach: 'C3',
    layoutType: 'chair',
    totalBerths: 75,
    rowsCount: 15,
    perRow: 5,
    leftCodes: ['WS', 'MS', 'AS'],
    rightCodes: ['AS', 'WS'],
  },
};

function createError(message, statusCode, code) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
}

function buildSeat(number, code, group, bayNumber) {
  return {
    number,
    code,
    label: BERTH_LABELS[code] || code,
    group,
    bayNumber,
  };
}

function generateSleeperBays(config) {
  const bays = [];
  for (let bayIdx = 0; bayIdx < config.baysCount; bayIdx += 1) {
    const start = bayIdx * config.perBay + 1;
    const bayNumber = bayIdx + 1;
    let cursor = start;

    const mainLeft = config.mainLeftCodes.map((code) =>
      buildSeat(cursor++, code, 'main', bayNumber)
    );
    const mainRight = config.mainRightCodes.map((code) =>
      buildSeat(cursor++, code, 'main', bayNumber)
    );
    const side = config.sideCodes.map((code) =>
      buildSeat(cursor++, code, 'side', bayNumber)
    );

    bays.push({
      bayNumber,
      mainLeft,
      mainRight,
      side,
    });
  }
  return bays;
}

function generateChairRows(config) {
  const rows = [];
  for (let rowIdx = 0; rowIdx < config.rowsCount; rowIdx += 1) {
    const start = rowIdx * config.perRow + 1;
    const rowNumber = rowIdx + 1;
    let cursor = start;

    const left = config.leftCodes.map((code) =>
      buildSeat(cursor++, code, 'left', rowNumber)
    );
    const right = config.rightCodes.map((code) =>
      buildSeat(cursor++, code, 'right', rowNumber)
    );

    rows.push({
      bayNumber: rowNumber,
      left,
      right,
    });
  }
  return rows;
}

export async function getCoachLayout({ travelClass = '2A', coachCode, berthNumber }) {
  const normalizedClass = String(travelClass || '2A').trim().toUpperCase();
  const config = COACH_CONFIGS[normalizedClass];

  if (!config) {
    throw createError(
      `Unsupported coach class "${travelClass}". Choose from 2A, 3A, SL, or CC.`,
      400,
      'INVALID_COACH_CLASS'
    );
  }

  let parsedBerth = null;
  if (berthNumber !== undefined && berthNumber !== null && String(berthNumber).trim() !== '') {
    parsedBerth = Number(berthNumber);
    if (
      !Number.isInteger(parsedBerth) ||
      parsedBerth < 1 ||
      parsedBerth > config.totalBerths
    ) {
      throw createError(
        `Berth/seat number must be between 1 and ${config.totalBerths} for ${config.travelClass}.`,
        400,
        'INVALID_BERTH'
      );
    }
  }

  const bays =
    config.layoutType === 'chair'
      ? generateChairRows(config)
      : generateSleeperBays(config);

  let highlightedSeat = null;
  if (parsedBerth !== null) {
    for (const bay of bays) {
      const seatsInBay =
        config.layoutType === 'chair'
          ? [...bay.left, ...bay.right]
          : [...bay.mainLeft, ...bay.mainRight, ...bay.side];
      const match = seatsInBay.find((s) => s.number === parsedBerth);
      if (match) {
        highlightedSeat = match;
        break;
      }
    }
  }

  return {
    travelClass: config.travelClass,
    classLabel: config.classLabel,
    coachCode: String(coachCode || config.defaultCoach).trim().toUpperCase(),
    layoutType: config.layoutType,
    totalBerths: config.totalBerths,
    bays,
    highlightedSeat,
    isDemo: true,
    dataLabel: 'Demo data',
  };
}
