// Run with: npm test (plain Node, nothing to install).
import assert from "node:assert/strict";
import test from "node:test";
import { computeFigures, shareFor } from "../src/lib/advisor/valuation.ts";

const factory = {
  stage: "STRUGGLING",
  capitalRequired: 60000,
  landBuildingsValue: 120000,
  machineryValue: 80000,
  machineryCondition: "fair",
  inventoryValue: 10000,
  receivables: 5000,
  cash: 1000,
  debts: 40000,
  monthlyRevenue: 9000,
  monthlyCosts: 11000,
  capacityUtilization: 30,
};

test("struggling factory with losses is valued on its net assets", () => {
  const f = computeFigures(factory);
  // 120000*0.85 + 80000*0.6*0.85 + 10000*0.7 + 5000*0.6 + 1000 - 40000
  assert.equal(f.netAssets.land, 102000);
  assert.equal(f.netAssets.machinery, 40800);
  assert.equal(f.netAssets.value, 102000 + 40800 + 7000 + 3000 + 1000 - 40000);
  assert.equal(f.valuation.method, "assets");
  assert.equal(f.earnings, null);
  assert.equal(f.monthlyProfit, -2000);
  assert.equal(f.monthlyCoverage, 30);
  assert.equal(f.negativeEquity, false);
});

test("partner share falls as the value rises", () => {
  const f = computeFigures(factory);
  assert.ok(f.partnerShare.low <= f.partnerShare.mid && f.partnerShare.mid <= f.partnerShare.high);
  assert.equal(f.partnerShare.mid, shareFor(60000, f.valuation.mid));
});

test("profitable business blends assets and earnings", () => {
  const f = computeFigures({ ...factory, stage: "EXISTING", monthlyRevenue: 20000, monthlyCosts: 15000 });
  assert.equal(f.valuation.method, "blend");
  assert.equal(f.earnings.annualProfit, 60000);
  assert.equal(f.earnings.low, 150000);
  assert.ok(f.valuation.mid > f.netAssets.mid * 0.6);
});

test("debts above assets: negative equity, partner share capped", () => {
  const f = computeFigures({ ...factory, debts: 400000 });
  assert.equal(f.negativeEquity, true);
  assert.equal(f.valuation.low, 0);
  assert.equal(f.partnerShare.high, 95);
});

test("idea with no assets has no valuation or share", () => {
  const f = computeFigures({ ...factory, stage: "IDEA", landBuildingsValue: 0, machineryValue: 0, inventoryValue: 0, receivables: 0, cash: 0, debts: 0, monthlyRevenue: 0, monthlyCosts: 0 });
  assert.equal(f.valuation.method, "idea");
  assert.equal(f.partnerShare, null);
});

test("bad numbers are treated as zero", () => {
  const f = computeFigures({ ...factory, cash: -5, inventoryValue: Number.NaN, capacityUtilization: 140 });
  assert.equal(f.netAssets.cash, 0);
  assert.equal(f.netAssets.inventory, 0);
  assert.equal(f.utilization, 100);
});

test("running business with no figures entered: 'missing', no share", () => {
  const f = computeFigures({ ...factory, landBuildingsValue: 0, machineryValue: 0, inventoryValue: 0, receivables: 0, cash: 0, debts: 0, monthlyRevenue: 0, monthlyCosts: 0 });
  assert.equal(f.valuation.method, "missing");
  assert.equal(f.partnerShare, null);
});
