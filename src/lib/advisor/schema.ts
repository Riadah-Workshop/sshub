// The shape of an advisor report, as a TypeScript type and as the JSON Schema that
// Claude's structured output must follow (output_config.format). Keep the two in step.

export type PlanPhase = {
  name: string;
  startWeek: number;
  weeks: number;
  goal: string;
  tasks: { title: string; detail: string }[];
};

export type ReportContent = {
  summary: string;
  health: { score: number; label: string; strengths: string[]; weaknesses: string[] };
  valuation: { narrative: string; adjustments: string[]; recommendIndependentValuer: boolean };
  partnership: {
    recommendedForm: "MUSHARAKA" | "MUDARABA" | "EQUITY" | "PROFIT_SHARE" | "REVENUE_SHARE" | "DEBT_TO_EQUITY";
    why: string;
    partnerShareLow: number;
    partnerShareHigh: number;
    profitSplit: string;
    partnerRole: string;
    governance: string[];
    exitOptions: string[];
    alternatives: { form: string; when: string; pros: string; cons: string }[];
  };
  feasibility: {
    verdict: "VIABLE" | "VIABLE_WITH_CONDITIONS" | "NOT_VIABLE";
    verdictReason: string;
    scenarios: { name: string; monthlyRevenue: number; monthlyCosts: number; note: string }[];
    breakEvenMonths: number;
    paybackYears: number;
    useOfFunds: { item: string; amount: number }[];
    assumptions: string[];
    risks: { risk: string; mitigation: string }[];
  };
  market: {
    notes: string;
    competitors: { name: string; kind: string; notes: string; differentiate: string }[];
  };
  agreement: {
    title: string;
    clauses: { heading: string; body: string }[];
    lawyerChecklist: string[];
  };
  plan: PlanPhase[];
  dos: string[];
  donts: string[];
  tips: string[];
};

const str = { type: "string" } as const;
const int = { type: "integer" } as const;
const num = { type: "number" } as const;
const strings = { type: "array", items: str } as const;
const obj = (properties: Record<string, unknown>) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
const list = (item: Record<string, unknown>) => ({ type: "array", items: obj(item) });

const SECTIONS = {
  summary: str,
  health: obj({ score: int, label: str, strengths: strings, weaknesses: strings }),
  valuation: obj({ narrative: str, adjustments: strings, recommendIndependentValuer: { type: "boolean" } }),
  partnership: obj({
    recommendedForm: { type: "string", enum: ["MUSHARAKA", "MUDARABA", "EQUITY", "PROFIT_SHARE", "REVENUE_SHARE", "DEBT_TO_EQUITY"] },
    why: str,
    partnerShareLow: int,
    partnerShareHigh: int,
    profitSplit: str,
    partnerRole: str,
    governance: strings,
    exitOptions: strings,
    alternatives: list({ form: str, when: str, pros: str, cons: str }),
  }),
  feasibility: obj({
    verdict: { type: "string", enum: ["VIABLE", "VIABLE_WITH_CONDITIONS", "NOT_VIABLE"] },
    verdictReason: str,
    scenarios: list({ name: str, monthlyRevenue: int, monthlyCosts: int, note: str }),
    breakEvenMonths: int,
    paybackYears: num,
    useOfFunds: list({ item: str, amount: int }),
    assumptions: strings,
    risks: list({ risk: str, mitigation: str }),
  }),
  market: obj({ notes: str, competitors: list({ name: str, kind: str, notes: str, differentiate: str }) }),
  agreement: obj({ title: str, clauses: list({ heading: str, body: str }), lawyerChecklist: strings }),
  plan: list({ name: str, startWeek: int, weeks: int, goal: str, tasks: list({ title: str, detail: str }) }),
  dos: strings,
  donts: strings,
  tips: strings,
} as const;

export type Section = keyof typeof SECTIONS;

// The whole report as one schema is too large for the API's structured-output grammar
// ("The compiled grammar is too large"), so it is written in four parts, each with its own small schema.
// Part 1 decides the partnership; parts 2-4 are written together and are given part 1 for consistency.
export const REPORT_PARTS: Section[][] = [
  ["summary", "health", "valuation", "partnership"],
  ["feasibility", "market"],
  ["agreement"],
  ["plan", "dos", "donts", "tips"],
];

export function partSchema(sections: Section[]) {
  return obj(Object.fromEntries(sections.map((k) => [k, SECTIONS[k]])));
}

// Light check of what came back, so a malformed answer is caught before it is shown or saved.
export function looksLikeReport(v: unknown): v is ReportContent {
  if (!v || typeof v !== "object") return false;
  const r = v as Record<string, unknown>;
  const p = r.partnership as Record<string, unknown> | undefined;
  return (
    typeof r.summary === "string" &&
    !!p &&
    typeof p.partnerShareLow === "number" &&
    Array.isArray(r.plan) &&
    Array.isArray((r.agreement as Record<string, unknown> | undefined)?.clauses) &&
    Array.isArray(r.dos)
  );
}
