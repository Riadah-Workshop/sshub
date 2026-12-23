import "server-only";
import { db } from "@/lib/db";
import type { CurrentUser } from "@/lib/auth/dal";
import { blockedIds, openReports } from "@/lib/services/moderation";
import { getSiteSettings } from "@/lib/settings";

// Everything a user's dashboard shows, shared by the website and the mobile API.
export async function getDashboard(user: CurrentUser) {
  // Questions and saved projects of people the user blocked are left out.
  const blocked = await blockedIds(user.id);
  const [myProjects, pendingQuestions, interests, saved] = await Promise.all([
    user.role === "OWNER"
      ? db.project.findMany({
          where: { ownerId: user.id },
          orderBy: { createdAt: "desc" },
          select: { id: true, title: true, status: true, reviewNote: true, capitalRequired: true, stage: true, governorate: true },
        })
      : [],
    user.role === "OWNER"
      ? db.question.findMany({
          where: { project: { ownerId: user.id }, answer: null, ...(blocked.length && { askerId: { notIn: blocked } }) },
          orderBy: { createdAt: "asc" },
          select: { id: true, body: true, createdAt: true, project: { select: { id: true, title: true } } },
        })
      : [],
    user.role === "INVESTOR"
      ? db.interest.findMany({
          where: { investorId: user.id },
          orderBy: { updatedAt: "desc" },
          select: { id: true, amount: true, project: { select: { id: true, title: true, status: true } } },
        })
      : [],
    db.savedProject.findMany({
      where: { userId: user.id, ...(blocked.length && { project: { ownerId: { notIn: blocked } } }) },
      orderBy: { createdAt: "desc" },
      select: { project: { select: { id: true, title: true, governorate: true, stage: true, capitalRequired: true } } },
    }),
  ]);
  return { myProjects, pendingQuestions, interests, saved: saved.map((s) => s.project) };
}

export async function getAdminOverview() {
  const [reports, counts, queue, professionals, settings, audit] = await Promise.all([
    openReports(),
    db.project.groupBy({ by: ["status"], _count: true }),
    db.project.findMany({
      where: { status: "PENDING_REVIEW" },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        title: true,
        summary: true,
        stage: true,
        governorate: true,
        capitalRequired: true,
        debtsDisclosure: true,
        createdAt: true,
        owner: { select: { username: true, verificationLevel: true } },
      },
    }),
    db.user.findMany({
      where: { status: "PENDING_APPROVAL" },
      orderBy: { createdAt: "asc" },
      select: { id: true, username: true, role: true, country: true, professionalProfile: true },
    }),
    getSiteSettings(),
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 30, include: { actor: { select: { username: true } } } }),
  ]);
  const count = (status: string) => counts.find((c) => c.status === status)?._count ?? 0;
  return {
    stats: {
      pendingReview: count("PENDING_REVIEW"),
      published: count("PUBLISHED"),
      changes: count("CHANGES_REQUESTED"),
      rejected: count("REJECTED"),
    },
    queue,
    reports,
    professionals,
    settings: { flagBanner: settings.flagBanner, visitorTour: settings.visitorTour, accountGuide: settings.accountGuide },
    audit: audit.map((e) => ({
      id: e.id,
      createdAt: e.createdAt,
      actor: e.actor?.username ?? null,
      action: e.action,
      targetType: e.targetType,
      targetId: e.targetId,
      detail: e.detail,
    })),
  };
}
