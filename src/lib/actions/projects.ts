"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/dal";
import { bool, optNum, str, type FormState } from "@/lib/forms";
import { isLocale } from "@/lib/i18n/config";
import { answerSchema, interestSchema, projectSchema, questionSchema } from "@/lib/validation";

export async function createProjectAction(lang: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user || user.role !== "OWNER") return { error: "generic" };

  const milestones = [0, 1, 2]
    .map((i) => ({
      title: str(fd, `m_title_${i}`)?.trim() ?? "",
      amount: str(fd, `m_amount_${i}`)?.trim() ?? "",
      condition: str(fd, `m_condition_${i}`)?.trim() ?? "",
    }))
    .filter((m) => m.title || m.amount || m.condition);

  const parsed = projectSchema.safeParse({
    title: str(fd, "title"),
    summary: str(fd, "summary"),
    description: str(fd, "description"),
    sector: str(fd, "sector"),
    governorate: str(fd, "governorate"),
    city: str(fd, "city"),
    stage: str(fd, "stage"),
    capitalRequired: str(fd, "capitalRequired"),
    partnerType: str(fd, "partnerType"),
    dealForm: str(fd, "dealForm"),
    offerText: str(fd, "offerText"),
    exitPlan: str(fd, "exitPlan"),
    risksText: str(fd, "risksText"),
    debtsDisclosure: str(fd, "debtsDisclosure"),
    foundedYear: optNum(fd, "foundedYear"),
    employees: optNum(fd, "employees"),
    premises: str(fd, "premises") || undefined,
    licensed: bool(fd, "licensed"),
    milestones,
  });
  if (!parsed.success) {
    const custom = parsed.error.issues.find((i) => i.message === "milestonesSum" || i.message === "debts");
    return { error: custom ? custom.message : "required" };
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
  await db.auditLog.create({
    data: { actorId: user.id, action: "project.submit", targetType: "Project", targetId: project.id },
  });
  redirect(`/${isLocale(lang) ? lang : "ar"}/dashboard`);
}

export async function toggleSaveAction(projectId: string) {
  const user = await getCurrentUser();
  if (!user) return;
  const key = { userId_projectId: { userId: user.id, projectId } };
  const existing = await db.savedProject.findUnique({ where: key });
  if (existing) await db.savedProject.delete({ where: key });
  else await db.savedProject.create({ data: { userId: user.id, projectId } });
  refresh();
}

async function publishedProject(projectId: string) {
  return db.project.findFirst({ where: { id: projectId, status: { in: ["PUBLISHED", "NEGOTIATING"] } }, select: { id: true, ownerId: true } });
}

export async function registerInterestAction(projectId: string, fd: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "INVESTOR") return;
  const parsed = interestSchema.safeParse({ amount: str(fd, "amount") });
  if (!parsed.success || !(await publishedProject(projectId))) return;
  await db.interest.upsert({
    where: { projectId_investorId: { projectId, investorId: user.id } },
    create: { projectId, investorId: user.id, amount: parsed.data.amount },
    update: { amount: parsed.data.amount },
  });
  refresh();
}

export async function requestIntroAction(projectId: string) {
  const user = await getCurrentUser();
  // Contacting an owner needs identity verification (level 1).
  if (!user || user.role !== "INVESTOR" || user.verificationLevel < 1) return;
  if (!(await publishedProject(projectId))) return;
  await db.introRequest.upsert({
    where: { projectId_fromId: { projectId, fromId: user.id } },
    create: { projectId, fromId: user.id },
    update: {},
  });
  refresh();
}

export async function askQuestionAction(projectId: string, fd: FormData) {
  const user = await getCurrentUser();
  if (!user || user.status !== "ACTIVE") return;
  const parsed = questionSchema.safeParse({ body: str(fd, "body") });
  const project = await publishedProject(projectId);
  if (!parsed.success || !project || project.ownerId === user.id) return;
  await db.question.create({ data: { projectId, askerId: user.id, body: parsed.data.body } });
  refresh();
}

export async function answerQuestionAction(questionId: string, fd: FormData) {
  const user = await getCurrentUser();
  if (!user) return;
  const parsed = answerSchema.safeParse({ answer: str(fd, "answer") });
  if (!parsed.success) return;
  const q = await db.question.findUnique({ where: { id: questionId }, select: { project: { select: { ownerId: true } } } });
  if (!q || q.project.ownerId !== user.id) return;
  await db.question.update({ where: { id: questionId }, data: { answer: parsed.data.answer, answeredAt: new Date() } });
  refresh();
}
