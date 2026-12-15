import { z } from "zod";

// The advisor questionnaire. Amounts are whole US dollars; free text is capped so a
// report request stays a reasonable size.
const money = z.coerce.number().int().min(0).max(1_000_000_000).catch(0);
const text = (max: number) => z.string().trim().max(max).catch("");

export const intakeSchema = z.object({
  situation: text(3000), // what is happening now, and why it is struggling (if it is)
  goal: text(1500), // what the owner wants from a partner
  products: text(1500),
  customers: text(1500),
  knownCompetitors: text(1500),
  landBuildingsValue: money,
  machineryValue: money,
  machineryCondition: z.enum(["good", "fair", "poor"]).catch("fair"),
  inventoryValue: money,
  receivables: money,
  cash: money,
  debts: money,
  debtsDetail: text(1500),
  monthlyRevenue: money,
  monthlyCosts: money,
  bestMonthlyRevenue: money,
  capacityUtilization: z.coerce.number().int().min(0).max(100).catch(0),
  partnerRole: z.enum(["capital", "capital_and_management", "expertise", "market_access"]).catch("capital"),
  keepControl: z.enum(["yes", "open"]).catch("open"),
  horizonYears: z.enum(["1", "3", "5"]).catch("3"),
  extra: text(2000),
});

export type Intake = z.infer<typeof intakeSchema>;

export function parseIntake(raw: unknown): Intake {
  return intakeSchema.parse(raw && typeof raw === "object" ? raw : {});
}

// Enough to write a useful report: a description of the situation and some numbers or a goal.
export function intakeComplete(i: Intake) {
  return i.situation.length >= 20 && i.goal.length >= 5;
}
