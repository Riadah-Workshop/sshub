"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/dal";
import { clearSessionCookie, currentWebToken } from "@/lib/auth/session";
import { bool, str, type FormState } from "@/lib/forms";
import { isLocale } from "@/lib/i18n/config";
import {
  changePassword,
  confirmEmailChange,
  deleteAccount,
  requestEmailChange,
  signOutOtherDevices,
  updateProfile,
} from "@/lib/services/account";

export async function updateProfileAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "unauthorized" };
  const result = await updateProfile(user.id, { username: str(fd, "username"), phone: str(fd, "phone"), country: str(fd, "country"), city: str(fd, "city") });
  if (!result.ok) return { error: result.error };
  refresh();
  return { ok: true };
}

export async function changePasswordAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "unauthorized" };
  const result = await changePassword(
    user.id,
    { current: str(fd, "current"), password: str(fd, "password"), confirm: str(fd, "confirm") ?? "" },
    await currentWebToken(),
  );
  return result.ok ? { ok: true } : { error: result.error };
}

export async function requestEmailChangeAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "unauthorized" };
  const result = await requestEmailChange(user.id, { email: str(fd, "email"), password: str(fd, "password") });
  return result.ok ? { ok: true } : { error: result.error };
}

// From the link sent to the new address; works without being signed in.
export async function confirmEmailChangeAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const result = await confirmEmailChange({ token: str(fd, "token") });
  return result.ok ? { ok: true } : { error: result.error };
}

type SessionsState = { error?: string; ok?: boolean; count?: number } | undefined;

export async function signOutOtherDevicesAction(_prev: SessionsState, _fd: FormData): Promise<SessionsState> {
  const user = await getCurrentUser();
  if (!user) return { error: "unauthorized" };
  const result = await signOutOtherDevices(user.id, await currentWebToken());
  return result.ok ? { ok: true, count: result.count } : { error: result.error };
}

export async function deleteAccountAction(lang: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "unauthorized" };
  const result = await deleteAccount(user.id, { password: str(fd, "password"), confirm: bool(fd, "confirm") });
  if (!result.ok) return { error: result.error };
  // The session row is gone with the account; drop the cookie too.
  await clearSessionCookie();
  redirect(`/${isLocale(lang) ? lang : "ar"}/account/deleted`);
}
