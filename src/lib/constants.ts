// Stable keys stored in the database. Display labels live in the dictionaries.

export const GOVERNORATES = [
  "damascus",
  "rif-dimashq",
  "aleppo",
  "homs",
  "hama",
  "latakia",
  "tartus",
  "idlib",
  "deir-ez-zor",
  "raqqa",
  "hasakah",
  "daraa",
  "suwayda",
  "quneitra",
] as const;

export const SECTORS = [
  "food",
  "industry",
  "textile",
  "agriculture",
  "technology",
  "health",
  "energy",
  "trade",
  "education",
  "construction",
  "tourism",
  "services",
] as const;

export const STAGES = ["IDEA", "EARLY", "FEASIBILITY", "EXISTING", "STRUGGLING"] as const;
export const PARTNER_TYPES = ["CAPITAL_ONLY", "FUNDING_PARTNER", "EFFORT_PARTNER", "EXPERTISE_PARTNER", "LABOR"] as const;
export const DEAL_FORMS = ["MUSHARAKA", "MUDARABA", "EQUITY", "PROFIT_SHARE", "WAGE", "OTHER"] as const;
export const SIGNUP_ROLES = ["INVESTOR", "OWNER", "EFFORT", "ADVISOR", "LAWYER"] as const;

export const CAPITAL_CAPS = [25000, 50000, 100000, 250000] as const;

export type Governorate = (typeof GOVERNORATES)[number];
export type Sector = (typeof SECTORS)[number];

// "$85,000" wrapped in Unicode isolates (LRI ... PDI) so it reads correctly inside Arabic text.
export function formatUsd(amount: number) {
  const sign = amount < 0 ? "\u2212" : "";
  return `\u2066${sign}$${Math.abs(amount).toLocaleString("en-US")}\u2069`;
}

// Shown on the support page, in the legal pages and in the app. The mailbox must exist.
export const SUPPORT_EMAIL = "support@ss-hub.tech";
