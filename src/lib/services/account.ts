import "server-only";
import { db } from "@/lib/db";
import { queueAccountMail } from "@/lib/account-mail";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { revokeOtherSessions } from "@/lib/auth/session";
import { consumeToken, issueToken } from "@/lib/auth/tokens";
import { rateLimit } from "@/lib/rate-limit";
import { passwordProblem } from "@/lib/password-policy";
import { emailSchema, profileSchema } from "@/lib/validation";
import { Prisma } from "@/generated/prisma/client";
import { b, fail, s, type Result } from "./common";

// Account settings shared by the website (server actions) and the app (/api/v1/me/*).

// The rateLimited message tells people to wait 15 minutes.
const LIMIT_WINDOW = 15 * 60 * 1000;
const recipient = { email: true, username: true, locale: true } as const;

// Steps that need the current password. 10 tries per account every 15 minutes, so a stolen
// session can't be used to guess the password.
async function checkPassword(userId: string, password: unknown): Promise<Result<{ user: { email: string; username: string; locale: string; role: string } }>> {
  if (!rateLimit(`password-check:${userId}`, 10, LIMIT_WINDOW)) return fail("rateLimited");
  const user = await db.user.findUnique({ where: { id: userId }, select: { passwordHash: true, role: true, ...recipient } });
  if (!user) return fail("unauthorized");
  const pw = s(password) ?? "";
  if (!pw || pw.length > 200 || !(await verifyPassword(pw, user.passwordHash))) return fail("wrongPassword");
  const { passwordHash: _hash, ...rest } = user;
  return { ok: true, user: rest };
}

// ---- Profile ----

export async function updateProfile(userId: string, raw: Record<string, unknown>): Promise<Result> {
  const parsed = profileSchema.safeParse({ username: s(raw.username), phone: s(raw.phone), country: s(raw.country), city: s(raw.city) });
  if (!parsed.success) return fail("required");
  try {
    await db.user.update({ where: { id: userId }, data: parsed.data });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return fail("usernameTaken");
    throw e;
  }
  await db.auditLog.create({ data: { actorId: userId, action: "user.profileUpdate", targetType: "User", targetId: userId } });
  return { ok: true };
}

// ---- Password ----

// Needs the current password. Keeps the session making the request and ends all the others.
export async function changePassword(userId: string, raw: Record<string, unknown>, keepToken: string | null): Promise<Result> {
  const password = s(raw.password) ?? "";
  if (raw.confirm !== undefined && s(raw.confirm) !== password) return fail("passwordMismatch");
  if (password.length < 10) return fail("passwordShort");
  const check = await checkPassword(userId, raw.current);
  if (!check.ok) return check;
  const weak = passwordProblem(password, check.user);
  if (weak) return fail(weak);

  await db.user.update({ where: { id: userId }, data: { passwordHash: await hashPassword(password) } });
  // Anyone holding an old reset link loses it too.
  await db.authToken.deleteMany({ where: { userId, purpose: "RESET_PASSWORD" } });
  await revokeOtherSessions(userId, keepToken);
  await db.auditLog.create({ data: { actorId: userId, action: "user.passwordChange", targetType: "User", targetId: userId } });
  queueAccountMail(check.user, "passwordChanged");
  return { ok: true };
}

// ---- Email address ----

// Needs the current password. The address changes only after the link sent to the new address
// is opened; the old address is told straight away and again when the change happens.
export async function requestEmailChange(userId: string, raw: Record<string, unknown>): Promise<Result> {
  const parsed = emailSchema.safeParse(s(raw.email));
  if (!parsed.success) return fail("required");
  const check = await checkPassword(userId, raw.password);
  if (!check.ok) return check;
  const newEmail = parsed.data;
  if (newEmail === check.user.email) return fail("sameEmail");
  if (await db.user.findUnique({ where: { email: newEmail }, select: { id: true } })) return fail("emailTaken");

  const token = await issueToken(userId, "CHANGE_EMAIL", newEmail);
  queueAccountMail({ ...check.user, email: newEmail }, "emailChange", token);
  queueAccountMail(check.user, "emailChangeRequested", undefined, newEmail);
  return { ok: true };
}

export async function confirmEmailChange(raw: Record<string, unknown>): Promise<Result> {
  const used = await consumeToken(s(raw.token) ?? "", "CHANGE_EMAIL");
  if (!used) return fail("tokenInvalid");
  const user = await db.user.findUnique({ where: { id: used.userId }, select: { id: true, ...recipient } });
  if (!user) return fail("tokenInvalid");
  try {
    await db.user.update({ where: { id: user.id }, data: { email: used.email, emailVerifiedAt: new Date() } });
  } catch (e) {
    // Someone registered the address in the meantime.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return fail("emailTaken");
    throw e;
  }
  // Links sent to the old address stop working.
  await db.authToken.deleteMany({ where: { userId: user.id, purpose: { in: ["RESET_PASSWORD", "VERIFY_EMAIL"] } } });
  await db.auditLog.create({ data: { actorId: user.id, action: "user.emailChange", targetType: "User", targetId: user.id } });
  queueAccountMail(user, "emailChanged", undefined, used.email);
  return { ok: true };
}

// ---- Sessions ----

export async function signOutOtherDevices(userId: string, keepToken: string | null): Promise<Result<{ count: number }>> {
  const count = await revokeOtherSessions(userId, keepToken);
  return { ok: true, count };
}

// ---- Delete account ----

// Deletes the account and everything that belongs to it: profile, consents, projects (with their
// milestones, questions and the interest other people registered in them), interest, questions
// asked, introduction requests, saved projects and every session. Audit log entries stay, with
// the person removed. Admin accounts are refused so the platform can't lose its last admin.
export async function deleteAccount(userId: string, raw: Record<string, unknown>): Promise<Result> {
  if (!b(raw.confirm)) return fail("required");
  const check = await checkPassword(userId, raw.password);
  if (!check.ok) return check;
  if (check.user.role === "ADMIN") return fail("adminDelete");

  await db.user.delete({ where: { id: userId } });
  await db.auditLog.create({ data: { actorId: null, action: "user.delete", targetType: "User", targetId: userId, detail: check.user.role } });
  queueAccountMail(check.user, "accountDeleted");
  return { ok: true };
}

// ---- Download my data ----

// Everything stored about the user, as JSON (for privacy requests). The password hash and
// session and link tokens are left out.
export async function exportAccountData(userId: string) {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      emailVerifiedAt: true,
      username: true,
      phone: true,
      role: true,
      status: true,
      verificationLevel: true,
      country: true,
      city: true,
      locale: true,
      createdAt: true,
      updatedAt: true,
      investorProfile: true,
      ownerProfile: true,
      professionalProfile: true,
      consents: { select: { kind: true, version: true, acceptedAt: true } },
      documents: { select: { kind: true, level: true, status: true, note: true, createdAt: true, reviewedAt: true } },
      projects: { include: { milestones: true, badges: true, updates: true, questions: { select: { body: true, answer: true, createdAt: true, answeredAt: true } } } },
      interests: { select: { amount: true, isLead: true, createdAt: true, updatedAt: true, project: { select: { id: true, title: true } } } },
      introRequests: { select: { message: true, status: true, ndaSignedAt: true, createdAt: true, project: { select: { id: true, title: true } } } },
      questions: { select: { body: true, answer: true, createdAt: true, answeredAt: true, project: { select: { id: true, title: true } } } },
      saved: { select: { createdAt: true, project: { select: { id: true, title: true } } } },
      serviceRequests: { select: { kind: true, topic: true, governorate: true, details: true, status: true, createdAt: true } },
      sessions: { select: { createdAt: true, expiresAt: true } },
    },
  });
  if (!user) return null;
  return { exportedAt: new Date().toISOString(), user };
}
