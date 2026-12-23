// Project advisor: types returned by /api/v1/advisor/* and /api/v1/projects/{id}/advisor
// (same shapes as the website's src/lib/advisor/schema.ts, valuation.ts and services/advisor.ts).
import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import { useAuth } from "./auth";

export type Intake = {
  situation: string;
  goal: string;
  products: string;
  customers: string;
  knownCompetitors: string;
  landBuildingsValue: number;
  machineryValue: number;
  machineryCondition: "good" | "fair" | "poor";
  inventoryValue: number;
  receivables: number;
  cash: number;
  debts: number;
  debtsDetail: string;
  monthlyRevenue: number;
  monthlyCosts: number;
  bestMonthlyRevenue: number;
  capacityUtilization: number;
  partnerRole: "capital" | "capital_and_management" | "expertise" | "market_access";
  keepControl: "yes" | "open";
  horizonYears: "1" | "3" | "5";
  extra: string;
};

export const EMPTY_INTAKE: Intake = {
  situation: "",
  goal: "",
  products: "",
  customers: "",
  knownCompetitors: "",
  landBuildingsValue: 0,
  machineryValue: 0,
  machineryCondition: "fair",
  inventoryValue: 0,
  receivables: 0,
  cash: 0,
  debts: 0,
  debtsDetail: "",
  monthlyRevenue: 0,
  monthlyCosts: 0,
  bestMonthlyRevenue: 0,
  capacityUtilization: 0,
  partnerRole: "capital",
  keepControl: "open",
  horizonYears: "3",
  extra: "",
};

type Range = { low: number; mid: number; high: number };
export type Figures = {
  netAssets: { land: number; machinery: number; inventory: number; receivables: number; cash: number; debts: number; value: number } & Range;
  earnings: ({ annualProfit: number; multipleLow: number; multipleHigh: number } & Range) | null;
  valuation: Range & { method: "assets" | "blend" | "idea" | "missing" };
  negativeEquity: boolean;
  capital: number;
  partnerShare: Range | null;
  monthlyProfit: number;
  utilization: number;
  monthlyCoverage: number | null;
};

export type PartnershipForm = "MUSHARAKA" | "MUDARABA" | "EQUITY" | "PROFIT_SHARE" | "REVENUE_SHARE" | "DEBT_TO_EQUITY";
export type Verdict = "VIABLE" | "VIABLE_WITH_CONDITIONS" | "NOT_VIABLE";

export type ReportContent = {
  summary: string;
  health: { score: number; label: string; strengths: string[]; weaknesses: string[] };
  valuation: { narrative: string; adjustments: string[]; recommendIndependentValuer: boolean };
  partnership: {
    recommendedForm: PartnershipForm;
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
    verdict: Verdict;
    verdictReason: string;
    scenarios: { name: string; monthlyRevenue: number; monthlyCosts: number; note: string }[];
    breakEvenMonths: number;
    paybackYears: number;
    useOfFunds: { item: string; amount: number }[];
    assumptions: string[];
    risks: { risk: string; mitigation: string }[];
  };
  market: { notes: string; competitors: { name: string; kind: string; notes: string; differentiate: string }[] };
  agreement: { title: string; clauses: { heading: string; body: string }[]; lawyerChecklist: string[] };
  plan: { name: string; startWeek: number; weeks: number; goal: string; tasks: { title: string; detail: string }[] }[];
  dos: string[];
  donts: string[];
  tips: string[];
};

export type TaskStatus = "TODO" | "DOING" | "DONE" | "SKIPPED";
export type ReviewStatus = "REQUESTED" | "IN_REVIEW" | "DONE" | "DECLINED";

export type PlanTask = {
  id: string;
  phase: number;
  phaseName: string;
  order: number;
  title: string;
  detail: string;
  startWeek: number;
  weeks: number;
  status: TaskStatus;
  note: string | null;
  doneAt: string | null;
  messages: { id: string; question: string; answer: string | null; createdAt: string }[];
};

export type Report = {
  id: string;
  status: "GENERATING" | "READY" | "FAILED";
  error: string | null;
  locale: string;
  createdAt: string;
  completedAt: string | null;
  planStart: string | null;
  project: { id: string; title: string; sector: string; governorate: string; stage: string; capitalRequired: number };
  ownerId: string;
  input: Intake;
  figures: Figures;
  content: ReportContent | null;
  tasks: PlanTask[];
  shares: { userId: string; username: string }[];
  reviews: { id: string; lawyerId: string; lawyer: string; status: ReviewStatus; message: string | null; notes: string | null; createdAt: string; updatedAt: string }[];
  viewer: "owner" | "admin" | "investor" | "lawyer";
};

export type Lawyer = { id: string; username: string; country: string; specialty: string; barAssociation: string | null };

export type AdvisorHub = {
  project: { id: string; title: string; stage: string; capitalRequired: number };
  intake: Intake | null;
  complete: boolean;
  preview: Figures | null;
  configured: boolean;
  // False until the owner agrees that their answers are sent to the AI provider.
  aiConsent: boolean;
  reports: { id: string; status: Report["status"]; createdAt: string }[];
  latest: Omit<Report, "viewer"> | null;
  lawyers: Lawyer[];
  candidates: { id: string; username: string; country: string }[];
};

export function useAdvisorHub(projectId: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["advisor", projectId, user?.id],
    queryFn: () => api<AdvisorHub>(`/projects/${projectId}/advisor`),
    enabled: !!user,
    // While a report is being written, check every few seconds.
    refetchInterval: (q) => (q.state.data?.latest?.status === "GENERATING" ? 4000 : false),
  });
}

export function useReport(id: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["report", id, user?.id],
    queryFn: () => api<{ report: Report }>(`/advisor/reports/${id}`),
    enabled: !!user,
    refetchInterval: (q) => (q.state.data?.report.status === "GENERATING" ? 4000 : false),
  });
}

export function useSharedReports() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["advisorShared", user?.id],
    queryFn: () => api<{ reports: { reportId: string; sharedAt: string; project: { id: string; title: string; governorate: string; stage: string } }[] }>("/advisor/shared"),
    enabled: user?.role === "INVESTOR",
  });
}

export function useLegalQueue() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["advisorLegal", user?.id],
    queryFn: () =>
      api<{ reviews: { id: string; status: ReviewStatus; message: string | null; createdAt: string; reportId: string; owner: string; project: { title: string; governorate: string } }[] }>("/advisor/legal"),
    enabled: user?.role === "LAWYER",
  });
}

export const addWeeks = (iso: string, weeks: number) => new Date(new Date(iso).getTime() + weeks * 7 * 86400_000);
