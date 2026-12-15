import type { ReportContent } from "./schema";

// Canned report for development and automated tests (ADVISOR_FAKE=1). Never used in production.
export function fakeReport(): ReportContent {
  return {
    summary: "Test report: the factory has solid assets but runs at 30% capacity and loses money each month. A working partner with capital can restore production within six months.",
    health: { score: 46, label: "Needs a rescue plan", strengths: ["Owned building", "Experienced team"], weaknesses: ["Monthly losses", "Overdue debts"] },
    valuation: { narrative: "Valued on net assets because the factory is losing money.", adjustments: ["Machines discounted for condition"], recommendIndependentValuer: true },
    partnership: {
      recommendedForm: "MUSHARAKA",
      why: "Capital and shared management suit a turnaround.",
      partnerShareLow: 30,
      partnerShareHigh: 40,
      profitSplit: "In proportion to capital, with 5% extra to the partner who manages.",
      partnerRole: "Finance and sales",
      governance: ["Joint bank account", "Monthly accounts shared"],
      exitOptions: ["Owner buys back the share after 3 years"],
      alternatives: [{ form: "Mudaraba", when: "If the partner gives only money", pros: "Simple", cons: "Partner has no say" }],
    },
    feasibility: {
      verdict: "VIABLE_WITH_CONDITIONS",
      verdictReason: "Viable if debts are rescheduled.",
      scenarios: [
        { name: "Cautious", monthlyRevenue: 14000, monthlyCosts: 12500, note: "50% capacity" },
        { name: "Expected", monthlyRevenue: 19000, monthlyCosts: 14500, note: "65% capacity" },
      ],
      breakEvenMonths: 5,
      paybackYears: 2.5,
      useOfFunds: [
        { item: "Machine repair", amount: 25000 },
        { item: "Raw materials", amount: 35000 },
      ],
      assumptions: ["Electricity 16 hours a day"],
      risks: [{ risk: "Raw material prices", mitigation: "Buy three months ahead" }],
    },
    market: { notes: "Local demand is steady.", competitors: [{ name: "Imported products (example to verify)", kind: "import", notes: "Cheaper", differentiate: "Faster delivery" }] },
    agreement: {
      title: "Draft partnership agreement (Musharaka)",
      clauses: [
        { heading: "Parties", body: "The owner and the partner." },
        { heading: "Capital", body: "The partner pays the capital in two stages." },
      ],
      lawyerChecklist: ["Check registration of the company"],
    },
    plan: [
      { name: "Preparation", startWeek: 0, weeks: 4, goal: "Sign and set up", tasks: [{ title: "Review the agreement with a lawyer", detail: "Use the platform's lawyer." }, { title: "Open a joint account", detail: "Both partners sign." }] },
      { name: "Restart", startWeek: 4, weeks: 8, goal: "Back to 50% capacity", tasks: [{ title: "Repair machines", detail: "Get three quotes." }] },
    ],
    dos: ["Keep monthly accounts"],
    donts: ["Do not take new debt before the restart"],
    tips: ["Agree on everything in writing"],
  };
}
