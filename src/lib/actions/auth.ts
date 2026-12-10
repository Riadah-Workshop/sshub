"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession, destroySession } from "@/lib/auth/session";
import { requiredConsents } from "@/lib/consents";
import { bool, list, str, type FormState } from "@/lib/forms";
import { isLocale } from "@/lib/i18n/config";
import {
  basicsSchema,
  effortSchema,
  investorSchema,
  loginSchema,
  ownerSchema,
  professionalSchema,
} from "@/lib/validation";
import { Prisma } from "@/generated/prisma/client";

function safeLang(lang: string) {
  return isLocale(lang) ? lang : "ar";
}

export async function loginAction(lang: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse({ email: str(fd, "email"), password: str(fd, "password") });
  if (!parsed.success) return { error: "invalid" };
  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  // Always run the hash check so response time doesn't reveal whether the email exists.
  const ok = await verifyPassword(
    parsed.data.password,
    user?.passwordHash ?? "scrypt$32768$8$1$AAAAAAAAAAAAAAAAAAAAAA==$AAAA",
  );
  if (!user || !ok || user.status === "SUSPENDED") return { error: "invalid" };
  await createSession(user.id);
  redirect(`/${safeLang(lang)}/${user.role === "ADMIN" ? "admin" : "dashboard"}`);
}

export async function logoutAction(lang: string) {
  await destroySession();
  redirect(`/${safeLang(lang)}`);
}

export async function registerAction(lang: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const basics = basicsSchema.safeParse({
    email: str(fd, "email"),
    username: str(fd, "username"),
    phone: str(fd, "phone"),
    password: str(fd, "password"),
    country: str(fd, "country"),
    city: str(fd, "city"),
    role: str(fd, "role"),
  });
  if (!basics.success) {
    const pw = basics.error.issues.some((i) => i.path[0] === "password");
    return { error: pw ? "passwordShort" : "required" };
  }
  const { role } = basics.data;

  const consents = requiredConsents(role);
  if (!consents.every((c) => bool(fd, `consent_${c}`))) return { error: "consents" };

  // Role-specific profile.
  let profile:
    | { kind: "investor"; data: Prisma.InvestorProfileCreateWithoutUserInput }
    | { kind: "owner"; data: Prisma.OwnerProfileCreateWithoutUserInput }
    | { kind: "professional"; data: Prisma.ProfessionalProfileCreateWithoutUserInput };

  if (role === "INVESTOR") {
    const p = investorSchema.safeParse({
      investorType: str(fd, "investorType"),
      budget: str(fd, "budget"),
      experience: str(fd, "experience"),
      sectors: list(fd, "sectors"),
      governorates: list(fd, "governorates"),
      stages: list(fd, "stages"),
      partnerTypes: list(fd, "partnerTypes"),
      horizon: str(fd, "horizon"),
      riskTolerance: str(fd, "riskTolerance"),
      fundsSource: str(fd, "fundsSource"),
    });
    if (!p.success) return { error: "required" };
    const [budgetMin, budgetMax] = p.data.budget.split("-").map(Number);
    profile = {
      kind: "investor",
      data: {
        investorType: p.data.investorType,
        budgetMin,
        budgetMax,
        experience: p.data.experience,
        sectors: p.data.sectors,
        governorates: p.data.governorates,
        stages: p.data.stages,
        partnerTypes: p.data.partnerTypes,
        horizon: p.data.horizon,
        riskTolerance: p.data.riskTolerance,
        fundsSource: p.data.fundsSource,
      },
    };
  } else if (role === "OWNER") {
    const p = ownerSchema.safeParse({
      stage: str(fd, "stage"),
      legalForm: str(fd, "legalForm"),
      field: str(fd, "field"),
      experienceYears: str(fd, "experienceYears"),
      governorate: str(fd, "governorate"),
      hasLicense: bool(fd, "hasLicense"),
    });
    if (!p.success) return { error: "required" };
    profile = { kind: "owner", data: p.data };
  } else if (role === "EFFORT") {
    const p = effortSchema.safeParse({
      skills: str(fd, "skills"),
      governorate: str(fd, "governorate"),
      availability: str(fd, "availability"),
    });
    if (!p.success) return { error: "required" };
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
      specialty: str(fd, "specialty"),
      yearsExperience: str(fd, "yearsExperience"),
      qualification: str(fd, "qualification"),
      languages: list(fd, "languages"),
      references: str(fd, "references"),
      profileUrl: str(fd, "profileUrl"),
      barAssociation: str(fd, "barAssociation"),
      barNumber: str(fd, "barNumber"),
      barBranch: str(fd, "barBranch"),
      liabilityInsurance: bool(fd, "liabilityInsurance"),
    });
    if (!p.success) return { error: "required" };
    if (role === "LAWYER" && (!p.data.barAssociation || !p.data.barNumber)) return { error: "required" };
    profile = { kind: "professional", data: p.data };
  }

  const { password, ...rest } = basics.data;
  const clash = await db.user.findFirst({
    where: { OR: [{ email: rest.email }, { username: rest.username }] },
    select: { email: true },
  });
  if (clash) return { error: clash.email === rest.email ? "emailTaken" : "usernameTaken" };

  let userId: string;
  try {
    const user = await db.user.create({
      data: {
        ...rest,
        passwordHash: await hashPassword(password),
        locale: safeLang(lang),
        status: role === "ADVISOR" || role === "LAWYER" ? "PENDING_APPROVAL" : "ACTIVE",
        consents: { create: [...consents, "PRIVACY" as const].map((kind) => ({ kind })) },
        ...(profile.kind === "investor" && { investorProfile: { create: profile.data } }),
        ...(profile.kind === "owner" && { ownerProfile: { create: profile.data } }),
        ...(profile.kind === "professional" && { professionalProfile: { create: profile.data } }),
      },
      select: { id: true },
    });
    userId = user.id;
  } catch (e) {
    // A concurrent sign-up with the same email or username.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { error: "emailTaken" };
    console.error(e);
    return { error: "generic" };
  }

  await db.auditLog.create({ data: { actorId: userId, action: "user.register", targetType: "User", targetId: userId, detail: role } });
  await createSession(userId);
  redirect(`/${safeLang(lang)}/dashboard`);
}
