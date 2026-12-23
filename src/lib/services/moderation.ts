import "server-only";
import { db } from "@/lib/db";
import type { CurrentUser } from "@/lib/auth/dal";
import type { ReportReason, ReportTarget } from "@/generated/prisma/enums";
import { fail, s, type Result } from "./common";

// Reports and blocks for user-written content (projects and public questions).
// App Store guideline 1.2 asks for both, plus a timely response: reports land in the admin dashboard.

export const REPORT_REASONS = ["SPAM", "FRAUD", "OFFENSIVE", "MISLEADING", "OTHER"] as const;
const REPORTS_PER_DAY = 20;
const DAY = 24 * 60 * 60 * 1000;

// Who wrote the reported or blocked content.
async function authorOf(type: ReportTarget, id: string): Promise<string | null> {
  if (type === "PROJECT") return (await db.project.findUnique({ where: { id }, select: { ownerId: true } }))?.ownerId ?? null;
  return (await db.question.findUnique({ where: { id }, select: { askerId: true } }))?.askerId ?? null;
}

export async function reportContent(user: CurrentUser, type: ReportTarget, targetId: string, raw: Record<string, unknown>): Promise<Result> {
  const reason = s(raw.reason);
  if (!reason || !(REPORT_REASONS as readonly string[]).includes(reason)) return fail("invalid");
  const details = s(raw.details)?.trim().slice(0, 1000) || null;
  const author = await authorOf(type, targetId);
  if (!author) return fail("notFound");
  if (author === user.id) return fail("forbidden");

  const key = { reporterId_targetType_targetId: { reporterId: user.id, targetType: type, targetId } };
  // Reporting the same thing twice keeps one report.
  if (await db.contentReport.findUnique({ where: key, select: { id: true } })) return { ok: true };
  const recent = await db.contentReport.count({ where: { reporterId: user.id, createdAt: { gte: new Date(Date.now() - DAY) } } });
  if (recent >= REPORTS_PER_DAY) return fail("rateLimited");
  await db.contentReport.create({ data: { reporterId: user.id, targetType: type, targetId, reason: reason as ReportReason, details } });
  return { ok: true };
}

// ---------- Blocks ----------

// Ids of the users this user has blocked.
export async function blockedIds(userId: string | undefined): Promise<string[]> {
  if (!userId) return [];
  return (await db.userBlock.findMany({ where: { blockerId: userId }, select: { blockedId: true } })).map((b) => b.blockedId);
}

export async function isBlockedBy(blockerId: string, userId: string): Promise<boolean> {
  return !!(await db.userBlock.findUnique({ where: { blockerId_blockedId: { blockerId, blockedId: userId } }, select: { blockerId: true } }));
}

// Block the owner of a project or the asker of a question. The app never sees user ids, so it sends the content's id.
export async function blockAuthor(user: CurrentUser, raw: Record<string, unknown>): Promise<Result> {
  const projectId = s(raw.projectId);
  const questionId = s(raw.questionId);
  const target = projectId ? await authorOf("PROJECT", projectId) : questionId ? await authorOf("QUESTION", questionId) : null;
  if (!target) return fail("notFound");
  if (target === user.id) return fail("forbidden");
  const who = await db.user.findUnique({ where: { id: target }, select: { role: true } });
  // Administrators moderate the platform, so they can't be blocked.
  if (!who || who.role === "ADMIN") return fail("forbidden");
  await db.userBlock.upsert({
    where: { blockerId_blockedId: { blockerId: user.id, blockedId: target } },
    create: { blockerId: user.id, blockedId: target },
    update: {},
  });
  return { ok: true };
}

export async function unblock(user: CurrentUser, blockedId: string): Promise<Result> {
  await db.userBlock.deleteMany({ where: { blockerId: user.id, blockedId } });
  return { ok: true };
}

export async function listBlocks(user: CurrentUser) {
  const rows = await db.userBlock.findMany({
    where: { blockerId: user.id },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true, blocked: { select: { id: true, username: true, country: true } } },
  });
  return { ok: true as const, blocks: rows.map((r) => ({ ...r.blocked, createdAt: r.createdAt })) };
}

// ---------- Administrator ----------

export async function openReports() {
  const reports = await db.contentReport.findMany({
    where: { status: "OPEN" },
    orderBy: { createdAt: "asc" },
    take: 100,
    select: { id: true, targetType: true, targetId: true, reason: true, details: true, createdAt: true, reporter: { select: { username: true } } },
  });
  const ids = (t: ReportTarget) => reports.filter((r) => r.targetType === t).map((r) => r.targetId);
  const [projects, questions] = await Promise.all([
    db.project.findMany({ where: { id: { in: ids("PROJECT") } }, select: { id: true, title: true, owner: { select: { username: true } } } }),
    db.question.findMany({ where: { id: { in: ids("QUESTION") } }, select: { id: true, body: true, projectId: true, asker: { select: { username: true } } } }),
  ]);
  const pById = new Map(projects.map((p) => [p.id, p]));
  const qById = new Map(questions.map((q) => [q.id, q]));
  return reports.map((r) => {
    const p = r.targetType === "PROJECT" ? pById.get(r.targetId) : undefined;
    const q = r.targetType === "QUESTION" ? qById.get(r.targetId) : undefined;
    return {
      id: r.id,
      targetType: r.targetType,
      reason: r.reason,
      details: r.details,
      createdAt: r.createdAt,
      reporter: r.reporter.username,
      // Null when the content was deleted after the report (for example with its author's account).
      projectId: p?.id ?? q?.projectId ?? null,
      text: p?.title ?? q?.body ?? null,
      author: p?.owner.username ?? q?.asker.username ?? null,
    };
  });
}

// decision: "dismiss" keeps the content; "remove" deletes the question or takes the project off the listing.
export async function resolveReport(admin: CurrentUser, reportId: string, decision: unknown): Promise<Result> {
  if (admin.role !== "ADMIN") return fail("forbidden");
  if (decision !== "dismiss" && decision !== "remove") return fail("invalid");
  const r = await db.contentReport.findUnique({ where: { id: reportId }, select: { id: true, status: true, targetType: true, targetId: true } });
  if (!r || r.status !== "OPEN") return fail("notFound");
  const status = decision === "remove" ? ("REMOVED" as const) : ("DISMISSED" as const);
  const done = { status, resolvedAt: new Date(), resolvedById: admin.id };

  if (decision === "remove") {
    if (r.targetType === "QUESTION") await db.question.deleteMany({ where: { id: r.targetId } });
    else await db.project.updateMany({ where: { id: r.targetId }, data: { status: "REJECTED" } });
    // Every open report about the same content is settled together.
    await db.contentReport.updateMany({ where: { targetType: r.targetType, targetId: r.targetId, status: "OPEN" }, data: done });
  } else {
    await db.contentReport.update({ where: { id: r.id }, data: done });
  }
  await db.auditLog.create({ data: { actorId: admin.id, action: `report.${decision}`, targetType: r.targetType === "PROJECT" ? "Project" : "Question", targetId: r.targetId } });
  return { ok: true };
}
