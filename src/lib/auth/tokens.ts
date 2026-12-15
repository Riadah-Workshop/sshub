import "server-only";
import { db } from "@/lib/db";
import type { TokenPurpose } from "@/generated/prisma/enums";
import { hashToken, newToken, TOKEN_PATTERN } from "./token-hash";

const HOUR = 60 * 60 * 1000;
// How long each kind of emailed link works.
const TTL: Record<TokenPurpose, number> = {
  VERIFY_EMAIL: 48 * HOUR,
  RESET_PASSWORD: 1 * HOUR,
  CHANGE_EMAIL: 24 * HOUR,
};

// Creates a single-use link token. Only the newest link of each kind works: older ones are removed.
export async function issueToken(userId: string, purpose: TokenPurpose, email: string): Promise<string> {
  const { token, hash } = newToken();
  await db.$transaction([
    db.authToken.deleteMany({ where: { userId, purpose } }),
    db.authToken.create({ data: { tokenHash: hash, userId, purpose, email, expiresAt: new Date(Date.now() + TTL[purpose]) } }),
  ]);
  return token;
}

async function liveRow(token: string, purpose: TokenPurpose) {
  if (!TOKEN_PATTERN.test(token)) return null;
  const row = await db.authToken.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!row || row.purpose !== purpose || row.usedAt || row.expiresAt.getTime() < Date.now()) return null;
  return row;
}

// Who a live link belongs to, without using it up (to check a new password before the link is spent).
export async function peekToken(token: string, purpose: TokenPurpose): Promise<{ userId: string; email: string } | null> {
  const row = await liveRow(token, purpose);
  return row ? { userId: row.userId, email: row.email } : null;
}

// True if the link can still be used (to show "this link has expired" before asking for anything).
export async function tokenIsLive(token: string, purpose: TokenPurpose): Promise<boolean> {
  return (await liveRow(token, purpose)) !== null;
}

// Marks the token used and returns who it belongs to, or null if it's unknown, expired or already used.
// The conditional update makes it single-use even when the same link is opened twice at once.
export async function consumeToken(token: string, purpose: TokenPurpose): Promise<{ userId: string; email: string } | null> {
  const row = await liveRow(token, purpose);
  if (!row) return null;
  const { count } = await db.authToken.updateMany({
    where: { id: row.id, usedAt: null, expiresAt: { gt: new Date() } },
    data: { usedAt: new Date() },
  });
  return count === 1 ? { userId: row.userId, email: row.email } : null;
}

// When the newest link of this kind was sent (for reminders and resend limits).
export async function lastIssuedAt(userId: string, purpose: TokenPurpose): Promise<Date | null> {
  const row = await db.authToken.findFirst({ where: { userId, purpose }, orderBy: { createdAt: "desc" }, select: { createdAt: true } });
  return row?.createdAt ?? null;
}
