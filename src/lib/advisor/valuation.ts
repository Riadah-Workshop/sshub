// Indicative valuation and partnership figures for the project advisor.
// Computed in code (not by the model) so every report uses the same, checkable arithmetic.
// No imports, so it can be unit tested with plain Node (see tests/advisor-valuation.test.mjs).
// All amounts are whole US dollars. These are rough indications to start a negotiation, not a
// certified valuation: the report says so and recommends an independent valuer for large deals.

export type Condition = "good" | "fair" | "poor";

export type ValuationInput = {
  stage: "IDEA" | "EARLY" | "FEASIBILITY" | "EXISTING" | "STRUGGLING";
  capitalRequired: number;
  landBuildingsValue: number; // owned land and buildings, at today's local market price
  machineryValue: number; // what the machines would sell for in working order
  machineryCondition: Condition;
  inventoryValue: number;
  receivables: number;
  cash: number;
  debts: number;
  monthlyRevenue: number; // average of the last 6 months
  monthlyCosts: number; // all running costs, including salaries and rent
  capacityUtilization: number; // 0-100
};

export type Range = { low: number; mid: number; high: number };

export type Figures = {
  netAssets: {
    land: number;
    machinery: number;
    inventory: number;
    receivables: number;
    cash: number;
    debts: number;
    value: number;
  } & Range;
  earnings: ({ annualProfit: number; multipleLow: number; multipleHigh: number } & Range) | null;
  valuation: Range & { method: "assets" | "blend" | "idea" | "missing" };
  negativeEquity: boolean;
  capital: number;
  partnerShare: Range | null; // % of the business for the capital, from the pre-money range
  monthlyProfit: number;
  utilization: number;
  monthlyCoverage: number | null; // months the capital covers current losses (losses only)
};

// Machines rarely sell for their full value; worse condition, deeper cut.
const CONDITION_FACTOR: Record<Condition, number> = { good: 0.8, fair: 0.6, poor: 0.4 };
// Discount for how hard it is to sell assets quickly in the Syrian market today.
const LIQUIDITY = 0.85;
// What share of book value usually turns into cash.
const INVENTORY_FACTOR = 0.7;
const RECEIVABLES_FACTOR = 0.6;
// Price-to-annual-profit multiples for small private businesses in a high-risk market.
const MULTIPLES: Partial<Record<ValuationInput["stage"], [number, number]>> = {
  EARLY: [1, 2],
  FEASIBILITY: [1, 2],
  EXISTING: [2.5, 4],
  STRUGGLING: [1.5, 3],
};

const round = (n: number, to = 100) => Math.round(n / to) * to;
const clampPct = (n: number) => Math.max(1, Math.min(95, Math.round(n)));
const nonNeg = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

function range(mid: number, spread: number): Range {
  return { low: round(mid * (1 - spread)), mid: round(mid), high: round(mid * (1 + spread)) };
}

// Share of the business that `capital` buys at a given pre-money value.
export function shareFor(capital: number, preMoney: number): number {
  if (capital <= 0) return 0;
  if (preMoney <= 0) return 95;
  return clampPct((capital / (preMoney + capital)) * 100);
}

export function computeFigures(raw: ValuationInput): Figures {
  const i = {
    ...raw,
    capitalRequired: nonNeg(raw.capitalRequired),
    landBuildingsValue: nonNeg(raw.landBuildingsValue),
    machineryValue: nonNeg(raw.machineryValue),
    inventoryValue: nonNeg(raw.inventoryValue),
    receivables: nonNeg(raw.receivables),
    cash: nonNeg(raw.cash),
    debts: nonNeg(raw.debts),
    monthlyRevenue: nonNeg(raw.monthlyRevenue),
    monthlyCosts: nonNeg(raw.monthlyCosts),
    capacityUtilization: Math.max(0, Math.min(100, Math.round(raw.capacityUtilization || 0))),
  };

  const land = round(i.landBuildingsValue * LIQUIDITY);
  const machinery = round(i.machineryValue * CONDITION_FACTOR[i.machineryCondition] * LIQUIDITY);
  const inventory = round(i.inventoryValue * INVENTORY_FACTOR);
  const receivables = round(i.receivables * RECEIVABLES_FACTOR);
  const cash = round(i.cash);
  const debts = round(i.debts);
  const assetsValue = land + machinery + inventory + receivables + cash - debts;
  const netAssets = { land, machinery, inventory, receivables, cash, debts, value: assetsValue, ...range(assetsValue, 0.15) };

  const monthlyProfit = i.monthlyRevenue - i.monthlyCosts;
  const annualProfit = monthlyProfit * 12;
  const mult = MULTIPLES[i.stage];
  const earnings =
    mult && annualProfit > 0
      ? {
          annualProfit,
          multipleLow: mult[0],
          multipleHigh: mult[1],
          low: round(annualProfit * mult[0]),
          mid: round((annualProfit * (mult[0] + mult[1])) / 2),
          high: round(annualProfit * mult[1]),
        }
      : null;

  // Profitable: 60% assets, 40% earnings. Loss-making: assets only. Idea with no assets: nothing to value yet.
  let valuation: Figures["valuation"];
  if (earnings) {
    const blend = (a: number, e: number) => round(Math.max(a, 0) * 0.6 + e * 0.4);
    valuation = { low: blend(netAssets.low, earnings.low), mid: blend(netAssets.mid, earnings.mid), high: blend(netAssets.high, earnings.high), method: "blend" };
  } else if (i.stage === "IDEA" && assetsValue <= 0) {
    valuation = { low: 0, mid: 0, high: 0, method: "idea" };
  } else if (land + machinery + inventory + receivables + cash === 0 && debts === 0) {
    // No figures were entered: say so instead of showing a value of zero.
    valuation = { low: 0, mid: 0, high: 0, method: "missing" };
  } else {
    valuation = { low: Math.max(0, netAssets.low), mid: Math.max(0, netAssets.mid), high: Math.max(0, netAssets.high), method: "assets" };
  }

  const negativeEquity = assetsValue < 0;
  // A higher value means a smaller share for the same capital, so "low" share comes from the "high" value.
  const partnerShare =
    i.capitalRequired > 0 && valuation.method !== "idea" && valuation.method !== "missing"
      ? {
          low: shareFor(i.capitalRequired, valuation.high),
          mid: shareFor(i.capitalRequired, valuation.mid),
          high: shareFor(i.capitalRequired, valuation.low),
        }
      : null;

  return {
    netAssets,
    earnings,
    valuation,
    negativeEquity,
    capital: i.capitalRequired,
    partnerShare,
    monthlyProfit,
    utilization: i.capacityUtilization,
    monthlyCoverage: monthlyProfit < 0 && i.capitalRequired > 0 ? Math.floor(i.capitalRequired / -monthlyProfit) : null,
  };
}
