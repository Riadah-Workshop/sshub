"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createSession, destroySession } from "@/lib/auth/session";
import { bool, list, str, type FormState } from "@/lib/forms";
import { isLocale } from "@/lib/i18n/config";
import { authenticate, registerUser } from "@/lib/services/auth";

const CONSENT_KINDS = ["TERMS", "RISK_DISCLOSURE", "SANCTIONS_AND_FUNDS", "NON_CIRCUMVENTION", "PROFESSIONAL_CONFIDENTIALITY"];
const TEXT = [
  "email", "username", "phone", "password", "country", "city", "role",
  "investorType", "budget", "experience", "horizon", "riskTolerance", "fundsSource",
  "stage", "legalForm", "field", "experienceYears", "governorate", "skills", "availability",
  "specialty", "yearsExperience", "qualification", "references", "profileUrl", "barAssociation", "barNumber", "barBranch",
];
const LISTS = ["sectors", "governorates", "stages", "partnerTypes", "languages"];
const BOOLS = ["hasLicense", "liabilityInsurance"];

function safeLang(lang: string) {
  return isLocale(lang) ? lang : "ar";
}

async function clientKey() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

export async function loginAction(lang: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const result = await authenticate({ email: str(fd, "email"), password: str(fd, "password") }, await clientKey());
  if (!result.ok) return { error: result.error };
  await createSession(result.user.id);
  redirect(`/${safeLang(lang)}/${result.user.role === "ADMIN" ? "admin" : "dashboard"}`);
}

export async function logoutAction(lang: string) {
  await destroySession();
  redirect(`/${safeLang(lang)}`);
}

export async function registerAction(lang: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const raw: Record<string, unknown> = {
    ...Object.fromEntries(TEXT.map((k) => [k, str(fd, k)])),
    ...Object.fromEntries(LISTS.map((k) => [k, list(fd, k)])),
    ...Object.fromEntries(BOOLS.map((k) => [k, bool(fd, k)])),
    consents: CONSENT_KINDS.filter((c) => bool(fd, `consent_${c}`)),
  };
  const result = await registerUser(raw, safeLang(lang));
  if (!result.ok) return { error: result.error };
  await createSession(result.userId);
  redirect(`/${safeLang(lang)}/dashboard`);
}
