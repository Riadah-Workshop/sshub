import "server-only";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { hashToken, newToken } from "./token-hash";

const COOKIE = "sshub_session";
const WEB_DAYS = 30;
// "Keep me logged in" unticked: the cookie ends with the browser, and the server forgets it after a day.
const WEB_SHORT_DAYS = 1;
// Mobile tokens live longer; the app keeps them in the Keychain/Keystore behind Face ID or fingerprint.
const MOBILE_DAYS = 90;
const DAY = 24 * 60 * 60 * 1000;

async function newSession(userId: string, days: number) {
  const { token, hash } = newToken();
  const expiresAt = new Date(Date.now() + days * DAY);
  await db.$transaction([
    // Tidy up this user's expired sessions while we're here.
    db.session.deleteMany({ where: { userId, expiresAt: { lt: new Date() } } }),
    db.session.create({ data: { tokenHash: hash, userId, expiresAt } }),
  ]);
  return { token, expiresAt };
}

async function userIdForToken(token: string): Promise<string | null> {
  const session = await db.session.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!session || session.expiresAt.getTime() < Date.now()) return null;
  return session.userId;
}

// ---- Web (httpOnly cookie) ----

export async function createSession(userId: string, remember = true) {
  const { token, expiresAt } = await newSession(userId, remember ? WEB_DAYS : WEB_SHORT_DAYS);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    // Without an expiry the browser drops the cookie when it closes.
    ...(remember && { expires: expiresAt }),
  });
}

export async function readSessionUserId(): Promise<string | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? userIdForToken(token) : null;
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  store.delete(COOKIE);
}

// The raw token of this browser's session, to keep it when signing out other devices.
export async function currentWebToken(): Promise<string | null> {
  return (await cookies()).get(COOKIE)?.value ?? null;
}

export async function clearSessionCookie() {
  (await cookies()).delete(COOKIE);
}

// ---- Mobile (Authorization: Bearer <token>) ----

export async function issueMobileToken(userId: string) {
  return newSession(userId, MOBILE_DAYS);
}

export async function readBearerUserId(request: Request): Promise<string | null> {
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+([A-Za-z0-9_-]{20,200})$/.exec(header);
  return match ? userIdForToken(match[1]) : null;
}

export function bearerToken(request: Request): string | null {
  return /^Bearer\s+([A-Za-z0-9_-]{20,200})$/.exec(request.headers.get("authorization") ?? "")?.[1] ?? null;
}

// Ends every session of a user, on the website and in the app (after a password reset).
export async function revokeAllSessions(userId: string) {
  await db.session.deleteMany({ where: { userId } });
}

// Ends every session except the one making the request ("sign out of other devices").
export async function revokeOtherSessions(userId: string, keepToken: string | null): Promise<number> {
  const { count } = await db.session.deleteMany({
    where: { userId, ...(keepToken && { tokenHash: { not: hashToken(keepToken) } }) },
  });
  return count;
}

export async function revokeBearer(request: Request) {
  const token = bearerToken(request);
  if (token) await db.session.deleteMany({ where: { tokenHash: hashToken(token) } });
}
