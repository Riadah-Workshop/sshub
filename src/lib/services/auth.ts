import "server-only";
import { db } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { requiredConsents } from "@/lib/consents";
import { isLocale } from "@/lib/i18n/config";
import { passwordProblem } from "@/lib/password-policy";
import { rateLimit } from "@/lib/rate-limit";
import {
  basicsSchema,
  effortSchema,
  investorSchema,
  loginSchema,
  ownerSchema,
  professionalSchema,
} from "@/lib/validation";
import { Prisma } from "@/generated/prisma/client";
import type { Role } from "@/generated/prisma/enums";
import { arr, b, fail, s, type Result } from "./common";
import { remindToVerify, sendVerificationEmail } from "./recovery";

const DUMMY_HASH = "scrypt$32768$8$1$AAAAAAAAAAAAAAAAAAAAAA==$AAAA";
// The rateLimited message tells people to wait 15 minutes.
const LIMIT_WINDOW = 15 * 60 * 1000;

export async function authenticate(
  raw: Record<string, unknown>,
  clientKey: string,
): Promise<Result<{ user: { id: string; role: Role } }>> {
  const parsed = loginSchema.safeParse({ email: s(raw.email), password: s(raw.password) });
  if (!parsed.success) return fail("invalid");
  // Per 15 minutes: 10 attempts per email from one client, 30 per client, and 100 per email overall.
  // Keying the tight limit on email + client means a stranger can't lock someone out of their account
  // from one address; the loose per-email limit still slows guessing one password from many addresses.
  const { email } = parsed.data;
  if (
    !rateLimit(`login-ip:${clientKey}`, 30, LIMIT_WINDOW) ||
    !rateLimit(`login:${email}:${clientKey}`, 10, LIMIT_WINDOW) ||
    !rateLimit(`login:${email}`, 100, LIMIT_WINDOW)
  ) {
    return fail("rateLimited");
  }
  const user = await db.user.findUnique({ where: { email } });
  // Always run the hash check so response time doesn't reveal whether the email exists.
  const ok = await verifyPassword(parsed.data.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok || user.status === "SUSPENDED") return fail("invalid");
  // A failed reminder must never block signing in.
  await remindToVerify(user).catch((e) => console.error("[mail] verification reminder", e));
  return { ok: true, user: { id: user.id, role: user.role } };
}

// The first sign-up step, checked on its own so the app can stop there instead of sending people back from the last step:
// the same rules as registerUser, plus whether the email or username is already taken. Nothing is saved.
export async function checkBasics(raw: Record<string, unknown>, clientKey: string): Promise<Result> {
  const basics = basicsSchema.omit({ role: true }).safeParse({
    email: s(raw.email),
    username: s(raw.username),
    phone: s(raw.phone),
    password: s(raw.password),
    country: s(raw.country),
    city: s(raw.city),
  });
  if (!basics.success) return fail(basics.error.issues.some((i) => i.path[0] === "password") ? "passwordShort" : "required");
  const weak = passwordProblem(basics.data.password, basics.data);
  if (weak) return fail(weak);
  if (!rateLimit(`register-check-ip:${clientKey}`, 30, LIMIT_WINDOW)) return fail("rateLimited");
  const clash = await db.user.findFirst({
    where: { OR: [{ email: basics.data.email }, { username: basics.data.username }] },
    select: { email: true },
  });
  if (clash) return fail(clash.email === basics.data.email ? "emailTaken" : "usernameTaken");
  return { ok: true };
}

// raw: flat fields (strings), lists (string arrays), booleans, and `consents` (array of kinds).
export async function registerUser(
  raw: Record<string, unknown>,
  locale: string,
  clientKey: string,
): Promise<Result<{ userId: string }>> {
  const basics = basicsSchema.safeParse({
    email: s(raw.email),
    username: s(raw.username),
    phone: s(raw.phone),
    password: s(raw.password),
    country: s(raw.country),
    city: s(raw.city),
    role: s(raw.role),
  });
  if (!basics.success) {
    const pw = basics.error.issues.some((i) => i.path[0] === "password");
    return fail(pw ? "passwordShort" : "required");
  }
  const { role } = basics.data;
  const weak = passwordProblem(basics.data.password, basics.data);
  if (weak) return fail(weak);

  const consents = requiredConsents(role);
  const accepted = new Set(arr(raw.consents));
  if (!consents.every((c) => accepted.has(c))) return fail("consents");

  let profile:
    | { kind: "investor"; data: Prisma.InvestorProfileCreateWithoutUserInput }
    | { kind: "owner"; data: Prisma.OwnerProfileCreateWithoutUserInput }
    | { kind: "professional"; data: Prisma.ProfessionalProfileCreateWithoutUserInput };

  if (role === "INVESTOR") {
    const p = investorSchema.safeParse({
      investorType: s(raw.investorType),
      budget: s(raw.budget),
      experience: s(raw.experience),
      sectors: arr(raw.sectors),
      governorates: arr(raw.governorates),
      stages: arr(raw.stages),
      partnerTypes: arr(raw.partnerTypes),
      horizon: s(raw.horizon),
      riskTolerance: s(raw.riskTolerance),
      fundsSource: s(raw.fundsSource),
    });
    if (!p.success) return fail("required");
    const { budget, ...rest } = p.data;
    const [budgetMin, budgetMax] = budget.split("-").map(Number);
    profile = { kind: "investor", data: { ...rest, budgetMin, budgetMax } };
  } else if (role === "OWNER") {
    const p = ownerSchema.safeParse({
      stage: s(raw.stage),
      legalForm: s(raw.legalForm),
      field: s(raw.field),
      experienceYears: s(raw.experienceYears),
      governorate: s(raw.governorate),
      hasLicense: b(raw.hasLicense),
    });
    if (!p.success) return fail("required");
    profile = { kind: "owner", data: p.data };
  } else if (role === "EFFORT") {
    const p = effortSchema.safeParse({
      skills: s(raw.skills),
      governorate: s(raw.governorate),
      availability: s(raw.availability),
    });
    if (!p.success) return fail("required");
    profile = {
      kind: "owner",
      data: {
        stage: "IDEA",
        legalForm: "individual",
        field: p.data.skills.slice(0, 120),
        experienceYears: "lt2",
        governorate: p.data.governorate,
        skills: p.data.skills,
        availability: p.data.availability,
      },
    };
  } else {
    const p = professionalSchema.safeParse({
      specialty: s(raw.specialty),
      yearsExperience: s(raw.yearsExperience),
      qualification: s(raw.qualification),
      languages: arr(raw.languages),
      references: s(raw.references),
      profileUrl: s(raw.profileUrl),
      barAssociation: s(raw.barAssociation),
      barNumber: s(raw.barNumber),
      barBranch: s(raw.barBranch),
      liabilityInsurance: b(raw.liabilityInsurance),
    });
    if (!p.success) return fail("required");
    if (role === "LAWYER" && (!p.data.barAssociation || !p.data.barNumber)) return fail("required");
    profile = { kind: "professional", data: p.data };
  }

  // 5 sign-ups per 15 minutes per client. Each password hash takes about 32 MiB of memory,
  // so this also caps how much one client can make the server allocate at once.
  if (!rateLimit(`register-ip:${clientKey}`, 5, LIMIT_WINDOW)) return fail("rateLimited");

  const { password, ...rest } = basics.data;
  const clash = await db.user.findFirst({
    where: { OR: [{ email: rest.email }, { username: rest.username }] },
    select: { email: true },
  });
  if (clash) return fail(clash.email === rest.email ? "emailTaken" : "usernameTaken");

  try {
    const user = await db.user.create({
      data: {
        ...rest,
        passwordHash: await hashPassword(password),
        locale: isLocale(locale) ? locale : "ar",
        status: role === "ADVISOR" || role === "LAWYER" ? "PENDING_APPROVAL" : "ACTIVE",
        consents: { create: [...consents, "PRIVACY" as const].map((kind) => ({ kind })) },
        ...(profile.kind === "investor" && { investorProfile: { create: profile.data } }),
        ...(profile.kind === "owner" && { ownerProfile: { create: profile.data } }),
        ...(profile.kind === "professional" && { professionalProfile: { create: profile.data } }),
      },
      select: { id: true },
    });
    await db.auditLog.create({ data: { actorId: user.id, action: "user.register", targetType: "User", targetId: user.id, detail: role } });
    await sendVerificationEmail(user.id).catch((e) => console.error("[mail] verification email", e));
    return { ok: true, userId: user.id };
  } catch (e) {
    // A concurrent sign-up with the same email or username.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return fail("emailTaken");
    console.error(e);
    return fail("generic");
  }
}
