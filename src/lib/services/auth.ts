import "server-only";
import { db } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { requiredConsents } from "@/lib/consents";
import { isLocale } from "@/lib/i18n/config";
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

const DUMMY_HASH = "scrypt$32768$8$1$AAAAAAAAAAAAAAAAAAAAAA==$AAAA";

export async function authenticate(
  raw: Record<string, unknown>,
  clientKey: string,
): Promise<Result<{ user: { id: string; role: Role } }>> {
  const parsed = loginSchema.safeParse({ email: s(raw.email), password: s(raw.password) });
  if (!parsed.success) return fail("invalid");
  // 10 attempts per 15 minutes per email and per client.
  const window = 15 * 60 * 1000;
  if (!rateLimit(`login:${parsed.data.email}`, 10, window) || !rateLimit(`login-ip:${clientKey}`, 30, window)) {
    return fail("rateLimited");
  }
  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  // Always run the hash check so response time doesn't reveal whether the email exists.
  const ok = await verifyPassword(parsed.data.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok || user.status === "SUSPENDED") return fail("invalid");
  return { ok: true, user: { id: user.id, role: user.role } };
}

// raw: flat fields (strings), lists (string arrays), booleans, and `consents` (array of kinds).
export async function registerUser(raw: Record<string, unknown>, locale: string): Promise<Result<{ userId: string }>> {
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
    return { ok: true, userId: user.id };
  } catch (e) {
    // A concurrent sign-up with the same email or username.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return fail("emailTaken");
    console.error(e);
    return fail("generic");
  }
}
