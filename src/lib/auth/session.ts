import "server-only";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { hashToken, newToken } from "./token-hash";

const COOKIE = "sshub_session";
const WEB_DAYS = 30;
// Mobile tokens live longer; the app keeps them in the Keychain/Keystore behind Face ID or fingerprint.
const MOBILE_DAYS = 90;
const DAY = 24 * 60 * 60 * 1000;

async function newSession(userId: string, days: number) {
  const { token, hash } = newToken();
  const expiresAt = new Date(Date.now() + days * DAY);
  await db.session.create({ data: { tokenHash: hash, userId, expiresAt } });
  return { token, expiresAt };
}

async function userIdForToken(token: string): Promise<string | null> {
  const session = await db.session.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!session || session.expiresAt.getTime() < Date.now()) return null;
  return session.userId;
}

// ---- Web (httpOnly cookie) ----

export async function createSession(userId: string) {
  const { token, expiresAt } = await newSession(userId, WEB_DAYS);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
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

// ---- Mobile (Authorization: Bearer <token>) ----

export async function issueMobileToken(userId: string) {
  return newSession(userId, MOBILE_DAYS);
}

export async function readBearerUserId(request: Request): Promise<string | null> {
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+([A-Za-z0-9_-]{20,200})$/.exec(header);
  return match ? userIdForToken(match[1]) : null;
}

// Ends every session of a user, on the website and in the app (after a password reset).
export async function revokeAllSessions(userId: string) {
  await db.session.deleteMany({ where: { userId } });
}

export async function revokeBearer(request: Request) {
  const match = /^Bearer\s+([A-Za-z0-9_-]{20,200})$/.exec(request.headers.get("authorization") ?? "");
  if (match) await db.session.deleteMany({ where: { tokenHash: hashToken(match[1]) } });
}
