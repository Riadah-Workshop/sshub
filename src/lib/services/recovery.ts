import "server-only";
import { db } from "@/lib/db";
import { queueAccountMail } from "@/lib/account-mail";
import { hashPassword } from "@/lib/auth/password";
import { revokeAllSessions } from "@/lib/auth/session";
import { consumeToken, issueToken, lastIssuedAt, peekToken } from "@/lib/auth/tokens";
import { passwordProblem } from "@/lib/password-policy";
import { rateLimit } from "@/lib/rate-limit";
import { emailSchema } from "@/lib/validation";
import { fail, s, type Result } from "./common";

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
// The rateLimited message tells people to wait 15 minutes.
const LIMIT_WINDOW = 15 * MINUTE;
// Signing in with an unconfirmed address re-sends the link at most this often.
const REMINDER_EVERY = 3 * DAY;

const recipient = { email: true, username: true, locale: true } as const;

// Forgot password. Always answers the same way, whether or not the email is registered,
// so the form can't be used to find out who has an account.
export async function requestPasswordReset(raw: Record<string, unknown>, clientKey: string): Promise<Result> {
  const parsed = emailSchema.safeParse(s(raw.email));
  if (!parsed.success) return fail("required");
  const email = parsed.data;
  // 5 requests per client and 3 per address every 15 minutes, so nobody can flood an inbox.
  if (!rateLimit(`reset-ip:${clientKey}`, 5, LIMIT_WINDOW) || !rateLimit(`reset:${email}`, 3, LIMIT_WINDOW)) return fail("rateLimited");

  const user = await db.user.findUnique({ where: { email }, select: { id: true, status: true, ...recipient } });
  if (user && user.status !== "SUSPENDED") {
    const token = await issueToken(user.id, "RESET_PASSWORD", user.email);
    queueAccountMail(user, "reset", token);
  }
  return { ok: true };
}

// Sets a new password from an emailed link, ends every session and tells the user by email.
export async function resetPassword(raw: Record<string, unknown>, clientKey: string): Promise<Result> {
  const token = s(raw.token) ?? "";
  const password = s(raw.password) ?? "";
  if (raw.confirm !== undefined && s(raw.confirm) !== password) return fail("passwordMismatch");
  if (!rateLimit(`reset-use-ip:${clientKey}`, 10, LIMIT_WINDOW)) return fail("rateLimited");

  // The password is checked before the link is used up, so a weak password or a typo doesn't spend it.
  const live = await peekToken(token, "RESET_PASSWORD");
  if (!live) return fail("tokenInvalid");
  const owner = await db.user.findUnique({ where: { id: live.userId }, select: { username: true } });
  const weak = passwordProblem(password, { email: live.email, username: owner?.username });
  if (weak) return fail(weak);

  const used = await consumeToken(token, "RESET_PASSWORD");
  if (!used) return fail("tokenInvalid");
  const user = await db.user.findUnique({ where: { id: used.userId }, select: { id: true, status: true, emailVerifiedAt: true, ...recipient } });
  // The link went to an address the account no longer uses.
  if (!user || user.email !== used.email || user.status === "SUSPENDED") return fail("tokenInvalid");

  await db.user.update({
    where: { id: user.id },
    // Opening the emailed link also proves the address works.
    data: { passwordHash: await hashPassword(password), ...(!user.emailVerifiedAt && { emailVerifiedAt: new Date() }) },
  });
  await revokeAllSessions(user.id);
  await db.auditLog.create({ data: { actorId: user.id, action: "user.passwordReset", targetType: "User", targetId: user.id } });
  queueAccountMail(user, "passwordChanged");
  return { ok: true };
}

// ---- Email confirmation ----

export async function sendVerificationEmail(userId: string, reminder = false) {
  const user = await db.user.findUnique({ where: { id: userId }, select: { emailVerifiedAt: true, ...recipient } });
  if (!user || user.emailVerifiedAt) return;
  const token = await issueToken(userId, "VERIFY_EMAIL", user.email);
  queueAccountMail(user, reminder ? "verifyReminder" : "verify", token);
}

// "Send the link again" from the account page or the app.
export async function resendVerification(userId: string): Promise<Result> {
  if (!rateLimit(`verify-resend:${userId}`, 3, 60 * MINUTE)) return fail("rateLimited");
  await sendVerificationEmail(userId);
  return { ok: true };
}

// Called after a successful sign-in: reminds people who haven't confirmed their address yet.
export async function remindToVerify(user: { id: string; emailVerifiedAt: Date | null }) {
  if (user.emailVerifiedAt) return;
  const last = await lastIssuedAt(user.id, "VERIFY_EMAIL");
  if (last && Date.now() - last.getTime() < REMINDER_EVERY) return;
  await sendVerificationEmail(user.id, true);
}

export async function verifyEmail(raw: Record<string, unknown>): Promise<Result> {
  const used = await consumeToken(s(raw.token) ?? "", "VERIFY_EMAIL");
  if (!used) return fail("tokenInvalid");
  const user = await db.user.findUnique({ where: { id: used.userId }, select: { email: true, emailVerifiedAt: true } });
  // The account changed its address after this link was sent.
  if (!user || user.email !== used.email) return fail("tokenInvalid");
  if (!user.emailVerifiedAt) {
    await db.user.update({ where: { id: used.userId }, data: { emailVerifiedAt: new Date() } });
    await db.auditLog.create({ data: { actorId: used.userId, action: "user.emailVerified", targetType: "User", targetId: used.userId } });
  }
  return { ok: true };
}
