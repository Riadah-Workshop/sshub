// Same keys as the website (src/lib/constants.ts there). Labels live in the dictionaries.
export const GOVERNORATES = [
  "damascus", "rif-dimashq", "aleppo", "homs", "hama", "latakia", "tartus",
  "idlib", "deir-ez-zor", "raqqa", "hasakah", "daraa", "suwayda", "quneitra",
] as const;

export const SECTORS = [
  "food", "industry", "textile", "agriculture", "technology", "health",
  "energy", "trade", "education", "construction", "tourism", "services",
] as const;

export const STAGES = ["IDEA", "EARLY", "FEASIBILITY", "EXISTING", "STRUGGLING"] as const;
export const PARTNER_TYPES = ["CAPITAL_ONLY", "FUNDING_PARTNER", "EFFORT_PARTNER", "EXPERTISE_PARTNER", "LABOR"] as const;
export const DEAL_FORMS = ["MUSHARAKA", "MUDARABA", "EQUITY", "PROFIT_SHARE", "WAGE", "OTHER"] as const;
export const SIGNUP_ROLES = ["INVESTOR", "OWNER", "EFFORT", "ADVISOR", "LAWYER"] as const;
export const CAPITAL_CAPS = [25000, 50000, 100000, 250000] as const;
export const INTEREST_AMOUNTS = [1000, 5000, 10000, 25000, 50000] as const;

// Same address as the website (src/lib/constants.ts there).
export const SUPPORT_EMAIL = "support@ss-hub.tech";

export type ConsentKind = "TERMS" | "RISK_DISCLOSURE" | "SANCTIONS_AND_FUNDS" | "NON_CIRCUMVENTION" | "PROFESSIONAL_CONFIDENTIALITY";

// Must match requiredConsents() on the website.
export function requiredConsents(role: (typeof SIGNUP_ROLES)[number]): ConsentKind[] {
  const base: ConsentKind[] = ["TERMS", "SANCTIONS_AND_FUNDS", "NON_CIRCUMVENTION"];
  if (role === "INVESTOR") return [...base, "RISK_DISCLOSURE"];
  if (role === "ADVISOR" || role === "LAWYER") return [...base, "PROFESSIONAL_CONFIDENTIALITY"];
  return base;
}

// "$85,000" with Unicode isolates so it reads correctly inside Arabic text.
export function usd(amount: number) {
  const sign = amount < 0 ? "\u2212" : "";
  return `\u2066${sign}$${Math.abs(amount).toLocaleString("en-US")}\u2069`;
}

export function fmt(template: string, vars: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => (k in vars ? String(vars[k]) : `{${k}}`));
}

// Same rules as the website's sign-up (src/lib/validation.ts there).
export const PHONE_PATTERN = /^\+?[0-9 ()-]{7,20}$/;

// Arabic-Indic and Persian digits to 0-9: Arabic keyboards type ٠١٢٣.
export function latinDigits(v: string): string {
  return v.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) & 0xf));
}
