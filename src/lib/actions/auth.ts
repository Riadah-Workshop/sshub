"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createSession, destroySession } from "@/lib/auth/session";
import { clientIp } from "@/lib/client-ip";
import { bool, list, str, type FormState } from "@/lib/forms";
import { isLocale } from "@/lib/i18n/config";
import { getCurrentUser } from "@/lib/auth/dal";
import { authenticate, registerUser } from "@/lib/services/auth";
import { requestPasswordReset, resendVerification, resetPassword, verifyEmail } from "@/lib/services/recovery";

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
  return clientIp(await headers());
}

export async function loginAction(lang: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const result = await authenticate({ email: str(fd, "email"), password: str(fd, "password") }, await clientKey());
  if (!result.ok) return { error: result.error };
  // The box is ticked by default; an unticked box isn't sent at all.
  await createSession(result.user.id, bool(fd, "remember"));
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
  const result = await registerUser(raw, safeLang(lang), await clientKey());
  if (!result.ok) return { error: result.error };
  await createSession(result.userId);
  redirect(`/${safeLang(lang)}/dashboard`);
}

export async function forgotPasswordAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const result = await requestPasswordReset({ email: str(fd, "email") }, await clientKey());
  return result.ok ? { ok: true } : { error: result.error };
}

export async function resetPasswordAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const result = await resetPassword(
    { token: str(fd, "token"), password: str(fd, "password"), confirm: str(fd, "confirm") ?? "" },
    await clientKey(),
  );
  return result.ok ? { ok: true } : { error: result.error };
}

export async function verifyEmailAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const result = await verifyEmail({ token: str(fd, "token") });
  return result.ok ? { ok: true } : { error: result.error };
}

export async function resendVerificationAction(_prev: FormState, _fd: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "unauthorized" };
  const result = await resendVerification(user.id);
  return result.ok ? { ok: true } : { error: result.error };
}
