import "server-only";
import { after } from "next/server";
import { answerQuestion, advisorConfigured, generateReport } from "@/lib/advisor/claude";
import { intakeComplete, parseIntake, type Intake } from "@/lib/advisor/intake";
import { queueAdvisorMail } from "@/lib/advisor/mail";
import { questionPrompt, questionSystem, reportPrompt, reportSystem, type ProjectFacts } from "@/lib/advisor/prompt";
import type { ReportContent } from "@/lib/advisor/schema";
import { computeFigures, type Figures } from "@/lib/advisor/valuation";
import type { CurrentUser } from "@/lib/auth/dal";
import { db } from "@/lib/db";
import { isLocale } from "@/lib/i18n/config";
import { fail, s, type Result } from "./common";

// Limits per owner, counted in the database so they survive restarts.
const REPORTS_PER_DAY = Number(process.env.ADVISOR_REPORTS_PER_DAY ?? 3);
const QUESTIONS_PER_DAY = Number(process.env.ADVISOR_QUESTIONS_PER_DAY ?? 30);
// A report still "generating" after this long was lost (for example, a restart).
const STALE_MS = 12 * 60_000;
const DAY = 24 * 60 * 60_000;

const projectFacts = {
  id: true,
  ownerId: true,
  title: true,
  summary: true,
  description: true,
  sector: true,
  governorate: true,
  city: true,
  stage: true,
  status: true,
  capitalRequired: true,
  partnerType: true,
  dealForm: true,
  offerText: true,
  risksText: true,
  debtsDisclosure: true,
  foundedYear: true,
  employees: true,
  licensed: true,
  premises: true,
  milestones: { orderBy: { order: "asc" as const }, select: { order: true, title: true, amount: true, condition: true } },
} as const;

async function ownedProject(user: CurrentUser, projectId: string) {
  const p = await db.project.findUnique({ where: { id: projectId }, select: { id: true, ownerId: true, title: true, stage: true, capitalRequired: true } });
  if (!p) return null;
  return p.ownerId === user.id || user.role === "ADMIN" ? p : null;
}

function figuresFor(stage: string, capital: number, i: Intake): Figures {
  return computeFigures({ stage: stage as Parameters<typeof computeFigures>[0]["stage"], capitalRequired: capital, ...i });
}

// ---------- Questionnaire ----------

export async function saveIntake(user: CurrentUser, projectId: string, raw: unknown): Promise<Result<{ intake: Intake; complete: boolean }>> {
  const p = await ownedProject(user, projectId);
  if (!p) return fail("notFound");
  const intake = parseIntake(raw);
  await db.advisorIntake.upsert({ where: { projectId }, create: { projectId, data: intake }, update: { data: intake } });
  return { ok: true, intake, complete: intakeComplete(intake) };
}

// ---------- Owner's advisor page ----------

export async function getAdvisor(user: CurrentUser, projectId: string) {
  const p = await ownedProject(user, projectId);
  if (!p) return fail("notFound");
  const [aiConsent, intakeRow, reports, lawyers, candidates] = await Promise.all([
    hasAiConsent(user.id),
    db.advisorIntake.findUnique({ where: { projectId } }),
    db.advisorReport.findMany({ where: { projectId }, orderBy: { createdAt: "desc" }, take: 10, select: { id: true, status: true, createdAt: true } }),
    db.user.findMany({
      where: { role: "LAWYER", status: "ACTIVE" },
      orderBy: { username: "asc" },
      take: 50,
      select: { id: true, username: true, country: true, professionalProfile: { select: { specialty: true, barAssociation: true } } },
    }),
    // Investors who showed interest or asked for an introduction can be given the report.
    db.user.findMany({
      where: { role: "INVESTOR", OR: [{ interests: { some: { projectId } } }, { introRequests: { some: { projectId } } }] },
      take: 100,
      select: { id: true, username: true, country: true },
    }),
  ]);
  const intake = intakeRow ? parseIntake(intakeRow.data) : null;
  const latest = reports[0] ? await loadReport(reports[0].id) : null;
  return {
    ok: true as const,
    project: p,
    intake,
    complete: intake ? intakeComplete(intake) : false,
    preview: intake ? figuresFor(p.stage, p.capitalRequired, intake) : null,
    configured: advisorConfigured(),
    aiConsent,
    reports,
    latest,
    lawyers: lawyers.map((l) => ({ id: l.id, username: l.username, country: l.country, specialty: l.professionalProfile?.specialty ?? "", barAssociation: l.professionalProfile?.barAssociation ?? null })),
    candidates,
  };
}

// ---------- Report ----------

// The owner agrees once that their answers are sent to the AI provider (App Store guideline 5.1.2(i)).
async function hasAiConsent(userId: string) {
  return !!(await db.consent.findFirst({ where: { userId, kind: "AI_PROCESSING" }, select: { id: true } }));
}

export async function requestReport(user: CurrentUser, projectId: string, locale: unknown, aiConsent?: unknown): Promise<Result<{ id: string }>> {
  const p = await ownedProject(user, projectId);
  if (!p) return fail("notFound");
  if (!advisorConfigured()) return fail("advisorOff");
  const agreed = await hasAiConsent(user.id);
  if (!agreed && aiConsent !== true) return fail("aiConsent");
  const row = await db.advisorIntake.findUnique({ where: { projectId } });
  const intake = row ? parseIntake(row.data) : null;
  if (!intake || !intakeComplete(intake)) return fail("advisorIncomplete");

  const since = new Date(Date.now() - DAY);
  const [recent, running] = await Promise.all([
    // Failed attempts don't use up the daily allowance.
    db.advisorReport.count({ where: { createdById: user.id, createdAt: { gte: since }, status: { not: "FAILED" } } }),
    db.advisorReport.count({ where: { projectId, status: "GENERATING", createdAt: { gte: new Date(Date.now() - STALE_MS) } } }),
  ]);
  if (running) return fail("advisorBusy");
  if (recent >= REPORTS_PER_DAY && user.role !== "ADMIN") return fail("advisorLimit");

  if (!agreed) await db.consent.create({ data: { userId: user.id, kind: "AI_PROCESSING" } });
  const lang = typeof locale === "string" && isLocale(locale) ? locale : "ar";
  const figures = figuresFor(p.stage, p.capitalRequired, intake);
  const report = await db.advisorReport.create({
    data: { projectId, createdById: user.id, locale: lang, input: intake, figures: figures as object },
    select: { id: true },
  });
  await db.auditLog.create({ data: { actorId: user.id, action: "advisor.report", targetType: "Project", targetId: projectId } });
  // Writing takes one to three minutes; the page and the app check back until it is ready.
  after(() => runReport(report.id));
  return { ok: true, id: report.id };
}

export async function runReport(reportId: string) {
  const r = await db.advisorReport.findUnique({
    where: { id: reportId },
    include: { project: { select: projectFacts }, createdBy: { select: { email: true, username: true, locale: true } } },
  });
  if (!r || r.status !== "GENERATING") return;
  const { id: _id, ownerId: _o, status: _s, ...facts } = r.project;
  try {
    const out = await generateReport(reportSystem(r.locale), reportPrompt(facts as ProjectFacts, parseIntake(r.input), r.figures as unknown as Figures));
    await db.$transaction([
      db.advisorReport.update({
        where: { id: reportId },
        data: { status: "READY", content: out.content as object, model: out.model, inputTokens: out.inputTokens, outputTokens: out.outputTokens, completedAt: new Date() },
      }),
      db.planTask.createMany({
        data: out.content.plan.flatMap((phase, pi) =>
          phase.tasks.map((t, ti) => ({
            reportId,
            phase: pi + 1,
            phaseName: phase.name.slice(0, 200),
            order: ti + 1,
            title: t.title.slice(0, 300),
            detail: t.detail.slice(0, 3000),
            startWeek: Math.max(0, Math.round(phase.startWeek)),
            weeks: Math.max(1, Math.round(phase.weeks)),
          })),
        ),
      }),
    ]);
    queueAdvisorMail(r.createdBy, "reportReady", { project: r.project.title, reportId, projectId: r.projectId });
  } catch (e) {
    console.error(`[advisor] report ${reportId} failed:`, e);
    await db.advisorReport.update({ where: { id: reportId }, data: { status: "FAILED", error: String(e instanceof Error ? e.message : e).slice(0, 500), completedAt: new Date() } });
  }
}

async function loadReport(id: string) {
  const r = await db.advisorReport.findUnique({
    where: { id },
    include: {
      project: { select: { id: true, title: true, ownerId: true, sector: true, governorate: true, stage: true, capitalRequired: true } },
      tasks: { orderBy: [{ phase: "asc" }, { order: "asc" }], include: { messages: { orderBy: { createdAt: "asc" } } } },
      shares: { select: { userId: true, user: { select: { username: true } } } },
      reviews: { orderBy: { createdAt: "desc" }, include: { lawyer: { select: { id: true, username: true } } } },
    },
  });
  if (!r) return null;
  if (r.status === "GENERATING" && Date.now() - r.createdAt.getTime() > STALE_MS) {
    await db.advisorReport.update({ where: { id }, data: { status: "FAILED", error: "Timed out", completedAt: new Date() } });
    r.status = "FAILED";
  }
  return {
    id: r.id,
    status: r.status,
    // Technical reason when writing failed (for example a wrong API key); shown in small print.
    error: r.status === "FAILED" ? r.error : null,
    locale: r.locale,
    createdAt: r.createdAt,
    completedAt: r.completedAt,
    planStart: r.planStart,
    project: { id: r.project.id, title: r.project.title, sector: r.project.sector, governorate: r.project.governorate, stage: r.project.stage, capitalRequired: r.project.capitalRequired },
    ownerId: r.project.ownerId,
    input: parseIntake(r.input),
    figures: r.figures as unknown as Figures,
    content: (r.content as ReportContent | null) ?? null,
    tasks: r.tasks.map((t) => ({
      id: t.id,
      phase: t.phase,
      phaseName: t.phaseName,
      order: t.order,
      title: t.title,
      detail: t.detail,
      startWeek: t.startWeek,
      weeks: t.weeks,
      status: t.status,
      note: t.note,
      doneAt: t.doneAt,
      messages: t.messages.map((m) => ({ id: m.id, question: m.question, answer: m.answer, createdAt: m.createdAt })),
    })),
    shares: r.shares.map((x) => ({ userId: x.userId, username: x.user.username })),
    reviews: r.reviews.map((v) => ({ id: v.id, lawyerId: v.lawyer.id, lawyer: v.lawyer.username, status: v.status, message: v.message, notes: v.notes, createdAt: v.createdAt, updatedAt: v.updatedAt })),
  };
}

export type LoadedReport = NonNullable<Awaited<ReturnType<typeof loadReport>>>;
export type ReportView = LoadedReport & { viewer: "owner" | "admin" | "investor" | "lawyer" };

// Owner and admins see everything. A shared investor sees the report without the plan's private notes
// and lawyer reviews. A lawyer sees it only while asked to review it, and only their own review.
export async function getReport(user: CurrentUser, reportId: string): Promise<Result<{ report: ReportView }>> {
  const r = await loadReport(reportId);
  if (!r) return fail("notFound");
  if (r.ownerId === user.id) return { ok: true, report: { ...r, viewer: "owner" } };
  if (user.role === "ADMIN") return { ok: true, report: { ...r, viewer: "admin" } };
  if (r.status !== "READY") return fail("notFound");
  if (user.role === "LAWYER" && r.reviews.some((v) => v.lawyerId === user.id && v.status !== "DECLINED")) {
    return { ok: true, report: { ...r, error: null, viewer: "lawyer", reviews: r.reviews.filter((v) => v.lawyerId === user.id), shares: [], tasks: r.tasks.map((t) => ({ ...t, note: null, messages: [] })) } };
  }
  if (r.shares.some((x) => x.userId === user.id)) {
    return { ok: true, report: { ...r, error: null, viewer: "investor", reviews: [], shares: [], tasks: r.tasks.map((t) => ({ ...t, note: null, messages: [] })) } };
  }
  return fail("notFound");
}

async function ownReport(user: CurrentUser, reportId: string) {
  const r = await db.advisorReport.findUnique({ where: { id: reportId }, select: { id: true, status: true, projectId: true, project: { select: { ownerId: true, title: true } } } });
  if (!r || (r.project.ownerId !== user.id && user.role !== "ADMIN")) return null;
  return r;
}

// ---------- Sharing ----------

export async function shareReport(user: CurrentUser, reportId: string, raw: Record<string, unknown>): Promise<Result<{ shared: boolean }>> {
  const r = await ownReport(user, reportId);
  if (!r || r.status !== "READY") return fail("notFound");
  const userId = s(raw.userId) ?? "";
  const on = raw.on !== false && raw.on !== "false";
  const investor = await db.user.findFirst({
    where: { id: userId, role: "INVESTOR", OR: [{ interests: { some: { projectId: r.projectId } } }, { introRequests: { some: { projectId: r.projectId } } }] },
    select: { id: true, email: true, username: true, locale: true },
  });
  if (!investor) return fail("notFound");
  if (on) {
    const existing = await db.reportShare.findUnique({ where: { reportId_userId: { reportId, userId } } });
    if (!existing) {
      await db.reportShare.create({ data: { reportId, userId } });
      queueAdvisorMail(investor, "reportShared", { project: r.project.title, reportId, projectId: r.projectId });
    }
  } else {
    await db.reportShare.deleteMany({ where: { reportId, userId } });
  }
  return { ok: true, shared: on };
}

export async function sharedWithMe(user: CurrentUser) {
  const rows = await db.reportShare.findMany({
    where: { userId: user.id, report: { status: "READY" } },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: { createdAt: true, report: { select: { id: true, createdAt: true, project: { select: { id: true, title: true, governorate: true, stage: true } } } } },
  });
  return rows.map((x) => ({ reportId: x.report.id, sharedAt: x.createdAt, project: x.report.project }));
}

// ---------- Follow-up plan ----------

export async function startPlan(user: CurrentUser, reportId: string, raw: Record<string, unknown>): Promise<Result<{ planStart: Date }>> {
  const r = await ownReport(user, reportId);
  if (!r || r.status !== "READY") return fail("notFound");
  const given = s(raw.start);
  const date = given && /^\d{4}-\d{2}-\d{2}$/.test(given) ? new Date(`${given}T00:00:00Z`) : new Date();
  if (Number.isNaN(date.getTime())) return fail("invalid");
  await db.advisorReport.update({ where: { id: reportId }, data: { planStart: date } });
  return { ok: true, planStart: date };
}

async function ownTask(user: CurrentUser, taskId: string) {
  const t = await db.planTask.findUnique({
    where: { id: taskId },
    include: { report: { select: { id: true, locale: true, content: true, project: { select: { ownerId: true, title: true, sector: true, governorate: true, stage: true } } } } },
  });
  if (!t || (t.report.project.ownerId !== user.id && user.role !== "ADMIN")) return null;
  return t;
}

const TASK_STATUS = ["TODO", "DOING", "DONE", "SKIPPED"] as const;

export async function updateTask(user: CurrentUser, taskId: string, raw: Record<string, unknown>): Promise<Result<{ status: string }>> {
  const t = await ownTask(user, taskId);
  if (!t) return fail("notFound");
  const status = TASK_STATUS.find((x) => x === s(raw.status)) ?? t.status;
  const note = raw.note === undefined ? t.note : (s(raw.note)?.trim().slice(0, 2000) || null);
  await db.planTask.update({ where: { id: taskId }, data: { status, note, doneAt: status === "DONE" ? (t.doneAt ?? new Date()) : null } });
  return { ok: true, status };
}

export async function askAboutTask(user: CurrentUser, taskId: string, raw: Record<string, unknown>): Promise<Result<{ message: { id: string; question: string; answer: string } }>> {
  const t = await ownTask(user, taskId);
  if (!t) return fail("notFound");
  if (!advisorConfigured()) return fail("advisorOff");
  if (!(await hasAiConsent(user.id))) return fail("aiConsent");
  const question = s(raw.question)?.trim().slice(0, 1000) ?? "";
  if (question.length < 3) return fail("required");
  const asked = await db.advisorMessage.count({ where: { task: { report: { createdById: user.id } }, createdAt: { gte: new Date(Date.now() - DAY) } } });
  if (asked >= QUESTIONS_PER_DAY && user.role !== "ADMIN") return fail("advisorLimit");
  const content = t.report.content as ReportContent | null;
  if (!content) return fail("notFound");
  let answer: string;
  try {
    answer = await answerQuestion(questionSystem(t.report.locale), questionPrompt(t.report.project, content, t, question));
  } catch (e) {
    console.error("[advisor] question failed:", e);
    return fail("generic");
  }
  const m = await db.advisorMessage.create({ data: { taskId, question, answer }, select: { id: true } });
  return { ok: true, message: { id: m.id, question, answer } };
}

// ---------- Lawyer review ----------

export async function requestLegalReview(user: CurrentUser, reportId: string, raw: Record<string, unknown>): Promise<Result<{ id: string }>> {
  const r = await ownReport(user, reportId);
  if (!r || r.status !== "READY") return fail("notFound");
  const lawyer = await db.user.findFirst({ where: { id: s(raw.lawyerId) ?? "", role: "LAWYER", status: "ACTIVE" }, select: { id: true, email: true, username: true, locale: true } });
  if (!lawyer) return fail("notFound");
  const open = await db.legalReview.findFirst({ where: { reportId, lawyerId: lawyer.id, status: { in: ["REQUESTED", "IN_REVIEW"] } }, select: { id: true } });
  if (open) return { ok: true, id: open.id };
  const review = await db.legalReview.create({
    data: { reportId, requesterId: user.id, lawyerId: lawyer.id, message: s(raw.message)?.trim().slice(0, 2000) || null },
    select: { id: true },
  });
  await db.auditLog.create({ data: { actorId: user.id, action: "advisor.legalRequest", targetType: "AdvisorReport", targetId: reportId } });
  queueAdvisorMail(lawyer, "legalRequested", { project: r.project.title, reportId, projectId: r.projectId });
  return { ok: true, id: review.id };
}

export async function legalQueue(user: CurrentUser) {
  if (user.role !== "LAWYER") return [];
  const rows = await db.legalReview.findMany({
    where: { lawyerId: user.id },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 50,
    select: { id: true, status: true, message: true, createdAt: true, reportId: true, requester: { select: { username: true } }, report: { select: { project: { select: { title: true, governorate: true } } } } },
  });
  return rows.map((v) => ({ id: v.id, status: v.status, message: v.message, createdAt: v.createdAt, reportId: v.reportId, owner: v.requester.username, project: v.report.project }));
}

const REVIEW_STATUS = ["IN_REVIEW", "DONE", "DECLINED"] as const;

export async function updateLegalReview(user: CurrentUser, reviewId: string, raw: Record<string, unknown>): Promise<Result<{ status: string }>> {
  const v = await db.legalReview.findUnique({
    where: { id: reviewId },
    include: { requester: { select: { email: true, username: true, locale: true } }, report: { select: { id: true, projectId: true, project: { select: { title: true } } } } },
  });
  if (!v || v.lawyerId !== user.id) return fail("notFound");
  const status = REVIEW_STATUS.find((x) => x === s(raw.status));
  if (!status) return fail("invalid");
  const notes = s(raw.notes)?.trim().slice(0, 8000) || null;
  if (status === "DONE" && !notes) return fail("required");
  await db.legalReview.update({ where: { id: reviewId }, data: { status, notes } });
  if (status === "DONE" || status === "DECLINED")
    queueAdvisorMail(v.requester, "legalDone", { project: v.report.project.title, reportId: v.report.id, projectId: v.report.projectId });
  return { ok: true, status };
}
