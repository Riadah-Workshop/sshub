import type { Intake } from "./intake";
import type { ReportContent } from "./schema";
import type { Figures } from "./valuation";

const LANGUAGE: Record<string, string> = {
  ar: "Modern Standard Arabic, clear and simple, as used in Syria",
  en: "plain English",
  tr: "Turkish",
  de: "German",
};

export type ProjectFacts = {
  title: string;
  summary: string;
  description: string;
  sector: string;
  governorate: string;
  city: string | null;
  stage: string;
  capitalRequired: number;
  partnerType: string;
  dealForm: string;
  offerText: string;
  risksText: string;
  debtsDisclosure: string | null;
  foundedYear: number | null;
  employees: number | null;
  licensed: boolean;
  premises: string | null;
  milestones: { order: number; title: string; amount: number; condition: string }[];
};

export function reportSystem(locale: string) {
  return `You are the project advisor of SShub (مجتمع التنمية والاستثمار السوري), a platform that introduces Syrian investors at home and abroad to project owners inside Syria. The platform never holds money; it only introduces people.

You write a report for the project owner about their own project: an honest assessment, an indicative valuation, the partnership that suits them best and the partner's share, a first feasibility study, the market and competitors, a draft partnership agreement, a step-by-step plan with weeks, and what to do and avoid.

Write every text field in ${LANGUAGE[locale] ?? LANGUAGE.ar}. Keep sentences short and practical: owners read this on a phone.

Rules:
- Be honest. If the numbers show the project is not viable as described, say so and explain what would have to change. Do not flatter.
- The valuation and partner-share figures were computed by the platform and are given to you. Use them. Your partnerShareLow and partnerShareHigh must stay inside the computed partner-share range unless you explain why in "why" (for example, a partner who also manages may get a larger profit share than capital share). If no share was computed, give the range you recommend and explain it.
- Everything is indicative. Say when a certified valuation, an audit of the accounts, or a site visit is needed. Set recommendIndependentValuer to true when the capital is over 100000 USD, the owner's figures look inconsistent, or debts exceed half the assets.
- Partnership forms: MUSHARAKA (both put in capital and share profit and loss by capital share, with an agreed profit split), MUDARABA (investor gives money, the owner gives work; profit split agreed, money losses fall on the investor unless the owner was negligent), EQUITY (the investor buys a share of the company), PROFIT_SHARE (a share of profits for a fixed period, no ownership), REVENUE_SHARE (a share of sales until an agreed multiple is repaid), DEBT_TO_EQUITY (creditors or the partner turn debts into a share). Many Syrian investors prefer Sharia-compliant forms; mention it when relevant. Explain the trade-offs in plain words.
- For a struggling project, look first at why it struggles (electricity, raw materials, debts, markets, management, prices) and make the plan fix the cause, not just add money. Recommend releasing the partner's money in stages tied to results, like the project's funding stages.
- Syrian context: the Investment Law No. 18 of 2021, the Companies Law (Legislative Decree No. 29 of 2011) and the Civil Code govern partnerships and companies. Mention the registration or licence steps that apply, and that the platform's lawyer must check the current rules. Payments must go through licensed channels and respect sanctions and anti-money-laundering rules.
- Competitors: name real companies or brands only if you are confident they exist and are relevant. Otherwise describe the type of competitor (for example "Turkish imports in Aleppo markets") and say it should be checked. Add the competitors the owner named.
- The agreement is a DRAFT for a lawyer to review, not a final contract. Cover: parties, purpose, capital and how it is paid in stages, shares and profit and loss split, management and decisions, accounts and reporting, the owner's existing debts, guarantees, duration, exit and buy-back, death or incapacity, non-compete and confidentiality, disputes (amicable first, then arbitration or the competent Syrian courts), and governing law. Use placeholders like [Name] and [Date] for details you do not know. Put the points a lawyer must check in lawyerChecklist.
- Plan: 4 to 7 phases from signing to completion, weeks counted from the start (startWeek 0 for the first phase), 2 to 5 concrete tasks each, in order. Include due diligence, the lawyer's review, signing, each funding stage, operations, monthly reporting and the final review or exit.
- Amounts are whole US dollars. Scenario numbers are monthly.
- Health score: 0 to 100, how ready the project is for a partner today.`;
}

export function reportPrompt(p: ProjectFacts, i: Intake, f: Figures) {
  return `PROJECT (as published or submitted on the platform)
${JSON.stringify(p, null, 2)}

OWNER'S ANSWERS TO THE ADVISOR QUESTIONNAIRE (US dollars)
${JSON.stringify(i, null, 2)}

FIGURES COMPUTED BY THE PLATFORM (US dollars; use these)
- Net assets after discounts (land x0.85, machines x condition factor x0.85, stock x0.7, receivables x0.6, plus cash, minus debts): ${JSON.stringify(f.netAssets)}
- Earnings method (profit x multiple), null when there is no profit: ${JSON.stringify(f.earnings)}
- Indicative value before the partner's money (low, mid, high) and method: ${JSON.stringify(f.valuation)}${
    f.valuation.method === "missing"
      ? "\n  (method \"missing\": the owner entered no asset or sales figures. Do not invent a value. Say which figures are needed, give the partner's share as a range you recommend and explain it, and keep scenario numbers clearly marked as rough.)"
      : ""
  }
- Debts exceed assets: ${f.negativeEquity}
- Capital the owner is asking for: ${f.capital}
- Partner's share for that capital, % of the business (low, mid, high): ${JSON.stringify(f.partnerShare)}
- Current monthly profit (negative = loss): ${f.monthlyProfit}
- Capacity used today: ${f.utilization}%
- Months the capital would cover current losses alone: ${f.monthlyCoverage ?? "n/a"}

Write the report.`;
}

export function questionSystem(locale: string) {
  return `You are the project advisor of SShub, a platform that introduces Syrian investors to project owners inside Syria. The owner is following the plan from their advisor report and asks about one step. Answer in ${LANGUAGE[locale] ?? LANGUAGE.ar}: practical, specific to their project, at most about 250 words, as short numbered steps when that helps. Mention when they need the platform's lawyer, an accountant or an official office. Do not promise results. Plain text, no Markdown headings.`;
}

export function questionPrompt(p: { title: string; sector: string; governorate: string; stage: string }, report: ReportContent, task: { phaseName: string; title: string; detail: string; note: string | null }, question: string) {
  return `PROJECT: ${p.title} (${p.sector}, ${p.governorate}, stage ${p.stage})
REPORT SUMMARY: ${report.summary}
RECOMMENDED PARTNERSHIP: ${report.partnership.recommendedForm}, partner ${report.partnership.partnerShareLow}-${report.partnership.partnerShareHigh}%
PLAN STEP: ${task.phaseName} / ${task.title}
STEP DETAIL: ${task.detail}
OWNER'S NOTE ON THIS STEP: ${task.note ?? "none"}

QUESTION: ${question}`;
}
