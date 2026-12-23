// Client for the SShub website's mobile API (/api/v1).
// Set EXPO_PUBLIC_API_URL to the live site, for example https://www.ss-hub.tech.
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? "https://www.ss-hub.tech").replace(/\/$/, "");
export const SITE_URL = (process.env.EXPO_PUBLIC_SITE_URL ?? API_URL).replace(/\/$/, "");

let token: string | null = null;
export function setApiToken(t: string | null) {
  token = t;
}

// Called when the server says the saved session no longer works (expired, password changed,
// signed out from another device or the account was deleted). Set by AuthProvider.
let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(fn: (() => void) | null) {
  onUnauthorized = fn;
}

export class ApiError extends Error {
  constructor(
    public code: string,
    public status: number,
  ) {
    super(code);
  }
}

type Options = { method?: "GET" | "POST"; body?: unknown };

export async function api<T = Record<string, unknown>>(path: string, { method = "GET", body }: Options = {}): Promise<T> {
  let res: Response;
  const sentToken = token;
  try {
    res = await fetch(`${API_URL}/api/v1${path}`, {
      method,
      headers: {
        Accept: "application/json",
        ...(body !== undefined && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("offline", 0);
  }
  let data: { ok?: boolean; error?: string } & Record<string, unknown>;
  try {
    data = await res.json();
  } catch {
    throw new ApiError(res.ok ? "generic" : "offline", res.status);
  }
  if (res.status === 401 && token && sentToken === token) onUnauthorized?.();
  if (!res.ok || data.ok === false) throw new ApiError(data.error ?? "generic", res.status);
  return data as T;
}

// ---- Types returned by the API ----

export type Role = "ADMIN" | "INVESTOR" | "OWNER" | "EFFORT" | "ADVISOR" | "LAWYER";
export type Stage = "IDEA" | "EARLY" | "FEASIBILITY" | "EXISTING" | "STRUGGLING";
export type PartnerType = "CAPITAL_ONLY" | "FUNDING_PARTNER" | "EFFORT_PARTNER" | "EXPERTISE_PARTNER" | "LABOR";
export type DealForm = "MUSHARAKA" | "MUDARABA" | "EQUITY" | "PROFIT_SHARE" | "WAGE" | "OTHER";
export type Badge =
  | "FIELD_VISIT"
  | "FEASIBILITY_APPROVED"
  | "REVENUE_VERIFIED"
  | "LEAD_INVESTOR"
  | "DEBTS_DISCLOSED"
  | "FROM_INCUBATOR"
  | "FROM_ACCELERATOR";
export type ProjectStatus =
  | "DRAFT"
  | "PENDING_REVIEW"
  | "CHANGES_REQUESTED"
  | "PUBLISHED"
  | "REJECTED"
  | "NEGOTIATING"
  | "PARTNERED"
  | "CLOSED";

export type Me = {
  id: string;
  email: string;
  username: string;
  phone: string;
  role: Role;
  status: "ACTIVE" | "PENDING_APPROVAL" | "SUSPENDED";
  verificationLevel: number;
  country: string;
  city: string;
  locale: string;
  emailVerifiedAt: string | null;
};

export type ProjectCard = {
  id: string;
  title: string;
  summary: string;
  sector: string;
  governorate: string;
  stage: Stage;
  partnerType: PartnerType;
  capitalRequired: number;
  badges: Badge[];
  pledged: number;
  investors: number;
  saved: boolean;
  match: number | null;
};

export type Question = {
  id: string;
  body: string;
  answer: string | null;
  answeredAt: string | null;
  createdAt: string;
  asker: { username: string; country: string };
};

export type ProjectDetail = {
  project: {
    id: string;
    title: string;
    summary: string;
    description: string;
    sector: string;
    governorate: string;
    city: string | null;
    stage: Stage;
    status: ProjectStatus;
    capitalRequired: number;
    partnerType: PartnerType;
    dealForm: DealForm;
    offerText: string;
    exitPlan: string | null;
    risksText: string;
    debtsDisclosure: string | null;
    foundedYear: number | null;
    employees: number | null;
    licensed: boolean;
    premises: string | null;
    investmentLicenseEligible: boolean | null;
    reviewNote: string | null;
    badges: Badge[];
    milestones: { id: string; order: number; title: string; amount: number; condition: string }[];
    questions: Question[];
  };
  visible: boolean;
  isOwner: boolean;
  canReport: boolean;
  pledged: number;
  investors: number;
  myInterest: number | null;
  introSent: boolean;
  saved: boolean;
  match: number | null;
};

export type Dashboard = {
  myProjects: { id: string; title: string; status: ProjectStatus; reviewNote: string | null; capitalRequired: number; stage: Stage; governorate: string }[];
  pendingQuestions: { id: string; body: string; createdAt: string; project: { id: string; title: string } }[];
  interests: { id: string; amount: number; project: { id: string; title: string; status: ProjectStatus } }[];
  saved: { id: string; title: string; governorate: string; stage: Stage; capitalRequired: number }[];
};

export type AdminOverview = {
  stats: { pendingReview: number; published: number; changes: number; rejected: number };
  queue: {
    id: string;
    title: string;
    summary: string;
    stage: Stage;
    governorate: string;
    capitalRequired: number;
    createdAt: string;
    owner: { username: string; verificationLevel: number };
  }[];
  reports: {
    id: string;
    targetType: "PROJECT" | "QUESTION";
    reason: "SPAM" | "FRAUD" | "OFFENSIVE" | "MISLEADING" | "OTHER";
    details: string | null;
    createdAt: string;
    reporter: string;
    projectId: string | null;
    text: string | null;
    author: string | null;
  }[];
  professionals: {
    id: string;
    username: string;
    role: Role;
    country: string;
    professionalProfile: { specialty: string; barAssociation: string | null; barNumber: string | null } | null;
  }[];
  settings: { flagBanner: boolean; visitorTour: boolean; accountGuide: boolean };
  audit: { id: string; createdAt: string; actor: string | null; action: string; targetType: string; targetId: string; detail: string | null }[];
};
