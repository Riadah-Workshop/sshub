import type { ConsentKind, Role } from "@/generated/prisma/enums";

// One checkbox per kind. The TERMS checkbox covers the privacy policy too,
// so PRIVACY is recorded alongside it but never shown on its own.
// AI_PROCESSING is asked for in the project advisor, not at sign-up.
export type ShownConsent = Exclude<ConsentKind, "PRIVACY" | "AI_PROCESSING">;

// Agreements each account type must accept at sign-up.
export function requiredConsents(role: Role): ShownConsent[] {
  const base: ShownConsent[] = ["TERMS", "SANCTIONS_AND_FUNDS", "NON_CIRCUMVENTION"];
  if (role === "INVESTOR") return [...base, "RISK_DISCLOSURE"];
  if (role === "ADVISOR" || role === "LAWYER") return [...base, "PROFESSIONAL_CONFIDENTIALITY"];
  return base;
}
