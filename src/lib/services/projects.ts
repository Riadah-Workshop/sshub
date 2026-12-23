import "server-only";
import { db } from "@/lib/db";
import type { CurrentUser } from "@/lib/auth/dal";
import { answerSchema, interestSchema, projectSchema, questionSchema } from "@/lib/validation";
import { b, fail, optNumStr, s, type Result } from "./common";
import { isBlockedBy } from "./moderation";

const VISIBLE = ["PUBLISHED", "NEGOTIATING"] as const;

// A published project the user may act on: an owner who blocked the user gets no interest, introductions or questions from them.
async function visibleProject(projectId: string, userId: string) {
  const p = await db.project.findFirst({ where: { id: projectId, status: { in: [...VISIBLE] } }, select: { id: true, ownerId: true } });
  if (!p || (await isBlockedBy(p.ownerId, userId))) return null;
  return p;
}

type RawMilestone = { title?: unknown; amount?: unknown; condition?: unknown };

export async function createProject(user: CurrentUser, raw: Record<string, unknown>): Promise<Result<{ id: string }>> {
  if (user.role !== "OWNER") return fail("forbidden");
  const milestones = (Array.isArray(raw.milestones) ? (raw.milestones as RawMilestone[]) : [])
    .slice(0, 3)
    .map((m) => ({ title: s(m?.title)?.trim() ?? "", amount: s(m?.amount)?.trim() ?? "", condition: s(m?.condition)?.trim() ?? "" }))
    .filter((m) => m.title || m.amount || m.condition);

  const parsed = projectSchema.safeParse({
    title: s(raw.title),
    summary: s(raw.summary),
    description: s(raw.description),
    sector: s(raw.sector),
    governorate: s(raw.governorate),
    city: s(raw.city),
    stage: s(raw.stage),
    capitalRequired: s(raw.capitalRequired),
    partnerType: s(raw.partnerType),
    dealForm: s(raw.dealForm),
    offerText: s(raw.offerText),
    exitPlan: s(raw.exitPlan),
    risksText: s(raw.risksText),
    debtsDisclosure: s(raw.debtsDisclosure),
    foundedYear: optNumStr(raw.foundedYear),
    employees: optNumStr(raw.employees),
    premises: s(raw.premises) || undefined,
    licensed: b(raw.licensed),
    milestones,
  });
  if (!parsed.success) {
    const custom = parsed.error.issues.find((i) => i.message === "milestonesSum" || i.message === "debts");
    return fail(custom ? (custom.message as "milestonesSum" | "debts") : "required");
  }

  const { milestones: ms, ...data } = parsed.data;
  const project = await db.project.create({
    data: {
      ...data,
      ownerId: user.id,
      status: "PENDING_REVIEW",
      milestones: { create: ms.map((m, i) => ({ ...m, order: i + 1 })) },
      ...(data.stage === "STRUGGLING" && { badges: { create: [{ kind: "DEBTS_DISCLOSED" }] } }),
    },
    select: { id: true },
  });
  await db.auditLog.create({ data: { actorId: user.id, action: "project.submit", targetType: "Project", targetId: project.id } });
  return { ok: true, id: project.id };
}

export async function toggleSave(user: CurrentUser, projectId: string): Promise<Result<{ saved: boolean }>> {
  const exists = await db.project.findUnique({ where: { id: projectId }, select: { id: true } });
  if (!exists) return fail("notFound");
  const key = { userId_projectId: { userId: user.id, projectId } };
  const existing = await db.savedProject.findUnique({ where: key });
  if (existing) await db.savedProject.delete({ where: key });
  else await db.savedProject.create({ data: { userId: user.id, projectId } });
  return { ok: true, saved: !existing };
}

export async function setInterest(user: CurrentUser, projectId: string, amount: unknown): Promise<Result> {
  if (user.role !== "INVESTOR") return fail("forbidden");
  const parsed = interestSchema.safeParse({ amount: s(amount) });
  if (!parsed.success) return fail("invalid");
  if (!(await visibleProject(projectId, user.id))) return fail("notFound");
  await db.interest.upsert({
    where: { projectId_investorId: { projectId, investorId: user.id } },
    create: { projectId, investorId: user.id, amount: parsed.data.amount },
    update: { amount: parsed.data.amount },
  });
  return { ok: true };
}

export async function requestIntro(user: CurrentUser, projectId: string): Promise<Result> {
  if (user.role !== "INVESTOR") return fail("forbidden");
  // Contacting an owner needs identity verification (level 1).
  if (user.verificationLevel < 1) return fail("needsVerification");
  if (!(await visibleProject(projectId, user.id))) return fail("notFound");
  await db.introRequest.upsert({
    where: { projectId_fromId: { projectId, fromId: user.id } },
    create: { projectId, fromId: user.id },
    update: {},
  });
  return { ok: true };
}

export async function askQuestion(user: CurrentUser, projectId: string, body: unknown): Promise<Result> {
  if (user.status !== "ACTIVE") return fail("forbidden");
  const parsed = questionSchema.safeParse({ body: s(body) });
  if (!parsed.success) return fail("invalid");
  const project = await visibleProject(projectId, user.id);
  if (!project) return fail("notFound");
  if (project.ownerId === user.id) return fail("forbidden");
  await db.question.create({ data: { projectId, askerId: user.id, body: parsed.data.body } });
  return { ok: true };
}

export async function answerQuestion(user: CurrentUser, questionId: string, answer: unknown): Promise<Result> {
  const parsed = answerSchema.safeParse({ answer: s(answer) });
  if (!parsed.success) return fail("invalid");
  const q = await db.question.findUnique({ where: { id: questionId }, select: { project: { select: { ownerId: true } } } });
  if (!q) return fail("notFound");
  if (q.project.ownerId !== user.id) return fail("forbidden");
  await db.question.update({ where: { id: questionId }, data: { answer: parsed.data.answer, answeredAt: new Date() } });
  return { ok: true };
}
