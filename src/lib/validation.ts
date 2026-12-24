import { z } from "zod";
import { DEAL_FORMS, GOVERNORATES, PARTNER_TYPES, SECTORS, SIGNUP_ROLES, STAGES } from "./constants";

const text = (max: number) => z.string().trim().min(1).max(max);
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

export const PHONE_PATTERN = /^\+?[0-9 ()-]{7,20}$/;

// Arabic-Indic and Persian digits to 0-9.
export function latinDigits(v: string): string {
  return v.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) & 0xf));
}

export const emailSchema = z.string().trim().toLowerCase().email().max(200);
export const newPasswordSchema = z.string().min(10).max(200);

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(200),
});

export const basicsSchema = z.object({
  email: emailSchema,
  username: z
    .string()
    .trim()
    .min(3)
    .max(30)
    .regex(/^[\p{L}\p{N}_.-]+$/u),
  // Arabic keyboards type ٠١٢٣ or ۰۱۲۳: those are stored as 0123.
  phone: z.preprocess((v) => (typeof v === "string" ? latinDigits(v) : v), z.string().trim().regex(PHONE_PATTERN)),
  password: newPasswordSchema,
  country: text(60),
  city: text(60),
  role: z.enum(SIGNUP_ROLES),
});

// What a user can change on the account page and in the app.
export const profileSchema = basicsSchema.pick({ username: true, phone: true, country: true, city: true });

export const investorSchema = z.object({
  investorType: z.enum(["individual", "company", "fund", "group"]),
  budget: z.enum(["0-10000", "10000-50000", "50000-250000", "250000-2000000"]),
  experience: z.enum(["first", "few", "many"]),
  sectors: z.array(z.enum(SECTORS)).max(SECTORS.length),
  governorates: z.array(z.enum(GOVERNORATES)).max(GOVERNORATES.length),
  stages: z.array(z.enum(STAGES)).max(STAGES.length),
  partnerTypes: z.array(z.enum(PARTNER_TYPES)).max(PARTNER_TYPES.length),
  horizon: z.enum(["short", "mid", "long"]),
  riskTolerance: z.enum(["low", "medium", "high"]),
  fundsSource: z.enum(["salary", "business", "savings", "inheritance"]),
});

export const ownerSchema = z.object({
  stage: z.enum(STAGES),
  legalForm: z.enum(["individual", "company", "registering"]),
  field: text(120),
  experienceYears: z.enum(["lt2", "2to5", "gt5"]),
  governorate: z.enum(GOVERNORATES),
  hasLicense: z.boolean(),
});

export const effortSchema = z.object({
  skills: text(600),
  governorate: z.enum(GOVERNORATES),
  availability: z.enum(["full", "part"]),
});

export const professionalSchema = z.object({
  specialty: text(160),
  yearsExperience: z.enum(["lt5", "5to10", "gt10"]),
  qualification: optionalText(200),
  languages: z.array(z.enum(["ar", "en", "tr", "de"])).min(1),
  references: optionalText(400),
  profileUrl: z
    .string()
    .trim()
    .max(300)
    .optional()
    .transform((v) => (v ? v : undefined))
    .pipe(z.string().url().optional()),
  barAssociation: optionalText(120),
  barNumber: optionalText(60),
  barBranch: optionalText(60),
  liabilityInsurance: z.boolean(),
});

const milestoneSchema = z.object({
  title: text(120),
  amount: z.coerce.number().int().positive(),
  condition: text(200),
});

export const projectSchema = z
  .object({
    title: text(120),
    summary: text(200),
    description: text(5000),
    sector: z.enum(SECTORS),
    governorate: z.enum(GOVERNORATES),
    city: optionalText(80),
    stage: z.enum(STAGES),
    capitalRequired: z.coerce.number().int().min(500).max(50_000_000),
    partnerType: z.enum(PARTNER_TYPES),
    dealForm: z.enum(DEAL_FORMS),
    offerText: text(2000),
    exitPlan: optionalText(2000),
    risksText: text(3000),
    debtsDisclosure: optionalText(3000),
    foundedYear: z.coerce.number().int().min(1950).max(2030).optional(),
    employees: z.coerce.number().int().min(0).max(100000).optional(),
    premises: z.enum(["owned", "rented", "none"]).optional(),
    licensed: z.boolean(),
    milestones: z.array(milestoneSchema).max(3),
  })
  .superRefine((p, ctx) => {
    if (p.milestones.length > 0) {
      const sum = p.milestones.reduce((s, m) => s + m.amount, 0);
      if (sum !== p.capitalRequired) ctx.addIssue({ code: "custom", message: "milestonesSum", path: ["milestones"] });
    }
    if (p.stage === "STRUGGLING" && !p.debtsDisclosure) {
      ctx.addIssue({ code: "custom", message: "debts", path: ["debtsDisclosure"] });
    }
  });

export const interestSchema = z.object({
  amount: z.coerce.number().int().min(100).max(50_000_000),
});

export const questionSchema = z.object({ body: text(1000) });
export const answerSchema = z.object({ answer: text(2000) });
export const reviewSchema = z.object({
  decision: z.enum(["approve", "changes", "reject"]),
  note: optionalText(1000),
});
