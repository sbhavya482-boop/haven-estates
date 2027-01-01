export const CITY_MARKET = {
  Mumbai: { appreciation: 0.072, rentalYield: 0.029, stampDuty: 0.06, note: 'Strong coastal capital demand & scarce Worli supply.' },
  Bengaluru: { appreciation: 0.085, rentalYield: 0.036, stampDuty: 0.056, note: 'High IT corridor demand driving steady rental yields.' },
  Gurugram: { appreciation: 0.09, rentalYield: 0.032, stampDuty: 0.07, note: 'Rapid luxury appreciation along Golf Course Road.' },
  Pune: { appreciation: 0.076, rentalYield: 0.034, stampDuty: 0.07, note: 'Balanced appreciation with strong family end-user demand.' },
  Hyderabad: { appreciation: 0.088, rentalYield: 0.035, stampDuty: 0.06, note: 'Fast-growing tech hub with attractive price-to-rent ratio.' },
  Goa: { appreciation: 0.094, rentalYield: 0.048, stampDuty: 0.05, note: 'Premium holiday-villa yields and lifestyle demand.' },
  Chennai: { appreciation: 0.068, rentalYield: 0.031, stampDuty: 0.07, note: 'Stable end-user market with low volatility.' },
  Noida: { appreciation: 0.079, rentalYield: 0.033, stampDuty: 0.07, note: 'Emerging infrastructure upside along Sector 150.' },
};

const TIER_RATE = { essential: 1850, signature: 2650, bespoke: 3850 };
const TIER_UPLIFT = { essential: 0.055, signature: 0.095, bespoke: 0.135 };
const TIER_RENT_BOOST = { essential: 0.14, signature: 0.22, bespoke: 0.3 };

export function getCityMarket(city) {
  return CITY_MARKET[city] || {
    appreciation: 0.075,
    rentalYield: 0.032,
    stampDuty: 0.06,
    note: 'Representative Indian urban residential benchmark.',
  };
}

export function calculateEMI(principal, annualRatePct, tenureYears) {
  const r = annualRatePct / 12 / 100;
  const n = Math.max(1, Math.round(tenureYears * 12));
  if (r <= 0) return principal / n;
  const pow = Math.pow(1 + r, n);
  return (principal * r * pow) / (pow - 1);
}

function remainingLoanBalance(principal, annualRatePct, tenureYears, elapsedYears) {
  const r = annualRatePct / 12 / 100;
  const n = Math.max(1, Math.round(tenureYears * 12));
  const p = Math.min(n, Math.max(0, Math.round(elapsedYears * 12)));
  if (p >= n) return 0;
  if (r <= 0) return principal * (1 - p / n);
  const powN = Math.pow(1 + r, n);
  const powP = Math.pow(1 + r, p);
  return Math.max(0, principal * ((powN - powP) / (powN - 1)));
}

/**
 * Generates year-by-year (0..15) Wealth + AI Renovation ROI projections
 * and finds the exact Rent vs Buy crossover year.
 */
export function simulateWealth({
  price,
  area = 2000,
  city = 'Mumbai',
  horizonYears = 10,
  downPaymentPct = 20,
  interestRate = 8.6,
  tenureYears = 20,
  includeInterior = true,
  interiorTier = 'signature',
  baseYear = 2027,
}) {
  const market = getCityMarket(city);
  const safePrice = Math.max(100000, Number(price) || 10000000);
  const safeArea = Math.max(400, Number(area) || 1800);
  const dp = safePrice * (Math.max(10, Math.min(80, downPaymentPct)) / 100);
  const loanPrincipal = Math.max(0, safePrice - dp);
  const stampDuty = safePrice * market.stampDuty;
  const interiorCost = includeInterior ? Math.round(safeArea * (TIER_RATE[interiorTier] || 2650)) : 0;
  const emi = calculateEMI(loanPrincipal, interestRate, tenureYears);

  const rentBoost = includeInterior ? (TIER_RENT_BOOST[interiorTier] || 0.22) : 0;
  const resaleBoost = includeInterior ? (TIER_UPLIFT[interiorTier] || 0.095) : 0;
  const baseMonthlyRent = (safePrice * market.rentalYield) / 12;
  const startingRent = baseMonthlyRent * (1 + rentBoost);

  const timeline = [];
  let cumulativeRent = 0;
  let crossoverYear = null;

  for (let yr = 0; yr <= 15; yr++) {
    const bareValue = safePrice * Math.pow(1 + market.appreciation, yr);
    // Interior uplift adds perceived resale value right away, gently depreciating relative share over time
    const interiorFactor = includeInterior ? resaleBoost * Math.max(0.55, 1 - yr * 0.025) : 0;
    const projectedValue = Math.round(bareValue * (1 + interiorFactor));
    const bonusValue = Math.round(projectedValue - bareValue);

    const loanRemaining = Math.round(remainingLoanBalance(loanPrincipal, interestRate, tenureYears, yr));
    const netEquity = Math.round(projectedValue - loanRemaining);

    if (yr > 0) {
      const yrRent = startingRent * Math.pow(1.05, yr - 1) * 12;
      cumulativeRent += yrRent;
    }

    const totalBuyOutlay = dp + stampDuty + interiorCost + emi * Math.min(yr, tenureYears) * 12;
    const buyNetPosition = Math.round(projectedValue - loanRemaining - totalBuyOutlay);
    const rentNetPosition = Math.round(-cumulativeRent);

    // Buying beats renting when net equity growth outpaces sunk rent cost
    if (crossoverYear === null && yr > 0 && netEquity >= totalBuyOutlay - dp - cumulativeRent * 0.25 && projectedValue - safePrice >= cumulativeRent * 0.8) {
      crossoverYear = yr;
    }

    timeline.push({
      year: baseYear + yr,
      yr,
      projectedValue,
      bareValue: Math.round(bareValue),
      bonusValue,
      loanRemaining,
      netEquity,
      cumulativeRent: Math.round(cumulativeRent),
      buyNetWorth: Math.round(projectedValue - loanRemaining),
      monthlyRentAtYear: Math.round(startingRent * Math.pow(1.05, yr)),
      buyNetPosition,
      rentNetPosition,
    });
  }

  // Fallback crossover based on net cumulative value vs cumulative rent outlay
  if (crossoverYear === null) {
    const found = timeline.find(p => p.yr > 0 && (p.projectedValue - safePrice) > p.cumulativeRent);
    crossoverYear = found ? found.yr : null;
  }

  const clampedHorizon = Math.max(0, Math.min(15, Math.round(horizonYears)));
  const active = timeline[clampedHorizon];

  return {
    market,
    emi: Math.round(emi),
    downPayment: Math.round(dp),
    stampDuty: Math.round(stampDuty),
    interiorCost,
    loanPrincipal: Math.round(loanPrincipal),
    startingMonthlyRent: Math.round(startingRent),
    crossoverYear,
    crossoverCalendarYear: crossoverYear !== null ? baseYear + crossoverYear : null,
    active,
    timeline,
  };
}
