import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/lib/db";

const COOKIE = "sshub_session";
const WEB_DAYS = 30;
// Mobile tokens live longer; the app keeps them in the Keychain/Keystore behind Face ID or fingerprint.
const MOBILE_DAYS = 90;
const DAY = 24 * 60 * 60 * 1000;

function hashToken(token: string) {
  // The secret makes stolen database rows useless without the server secret.
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters");
  return createHash("sha256").update(secret).update(token).digest("hex");
}

async function newSession(userId: string, days: number) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + days * DAY);
  await db.session.create({ data: { tokenHash: hashToken(token), userId, expiresAt } });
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

export async function revokeBearer(request: Request) {
  const match = /^Bearer\s+([A-Za-z0-9_-]{20,200})$/.exec(request.headers.get("authorization") ?? "");
  if (match) await db.session.deleteMany({ where: { tokenHash: hashToken(match[1]) } });
}
