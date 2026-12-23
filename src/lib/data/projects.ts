import "server-only";
import { db } from "@/lib/db";
import { matchScore } from "@/lib/matching";
import type { CurrentUser } from "@/lib/auth/dal";
import type { PartnerType, ProjectStage } from "@/generated/prisma/enums";
import { GOVERNORATES, PARTNER_TYPES, STAGES } from "@/lib/constants";
import { blockedIds } from "@/lib/services/moderation";

export type ProjectFilters = {
  stage?: ProjectStage;
  governorate?: string;
  partner?: PartnerType;
  capMax?: number;
  sortMatch: boolean;
};

export function parseFilters(sp: Record<string, string | string[] | undefined>): ProjectFilters {
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const stage = one("stage");
  const gov = one("gov");
  const partner = one("partner");
  const cap = Number(one("cap"));
  return {
    stage: (STAGES as readonly string[]).includes(stage ?? "") ? (stage as ProjectStage) : undefined,
    governorate: (GOVERNORATES as readonly string[]).includes(gov ?? "") ? gov : undefined,
    partner: (PARTNER_TYPES as readonly string[]).includes(partner ?? "") ? (partner as PartnerType) : undefined,
    capMax: Number.isFinite(cap) && cap > 0 ? cap : undefined,
    sortMatch: one("sort") === "match",
  };
}

const VISIBLE = ["PUBLISHED", "NEGOTIATING"] as const;

export async function listProjects(filters: ProjectFilters, user: CurrentUser | null) {
  // Projects of people the user blocked stay out of their lists.
  const blocked = await blockedIds(user?.id);
  const projects = await db.project.findMany({
    where: {
      status: { in: [...VISIBLE] },
      ...(blocked.length && { ownerId: { notIn: blocked } }),
      ...(filters.stage && { stage: filters.stage }),
      ...(filters.governorate && { governorate: filters.governorate }),
      ...(filters.partner && { partnerType: filters.partner }),
      ...(filters.capMax && { capitalRequired: { lte: filters.capMax } }),
    },
    orderBy: { publishedAt: "desc" },
    take: 60,
    select: {
      id: true,
      title: true,
      summary: true,
      sector: true,
      governorate: true,
      stage: true,
      partnerType: true,
      capitalRequired: true,
      badges: { select: { kind: true } },
    },
  });
  const ids = projects.map((p) => p.id);
  const [sums, saved, profile] = await Promise.all([
    db.interest.groupBy({ by: ["projectId"], where: { projectId: { in: ids } }, _sum: { amount: true }, _count: true }),
    user ? db.savedProject.findMany({ where: { userId: user.id, projectId: { in: ids } }, select: { projectId: true } }) : [],
    user?.role === "INVESTOR" ? db.investorProfile.findUnique({ where: { userId: user.id } }) : null,
  ]);
  const sumBy = new Map(sums.map((s) => [s.projectId, { pledged: s._sum.amount ?? 0, investors: s._count }]));
  const savedSet = new Set(saved.map((s) => s.projectId));

  const rows = projects.map((p) => ({
    ...p,
    badges: p.badges.map((b) => b.kind),
    pledged: sumBy.get(p.id)?.pledged ?? 0,
    investors: sumBy.get(p.id)?.investors ?? 0,
    saved: savedSet.has(p.id),
    match: profile ? matchScore(profile, p) : null,
  }));
  if (filters.sortMatch && profile) rows.sort((a, b) => (b.match ?? 0) - (a.match ?? 0));
  return { rows, canSave: !!user, hasProfile: !!profile };
}

export async function getProject(id: string, user: CurrentUser | null) {
  const project = await db.project.findUnique({
    where: { id },
    include: {
      milestones: { orderBy: { order: "asc" } },
      badges: { select: { kind: true } },
      questions: { orderBy: { createdAt: "asc" }, include: { asker: { select: { username: true, country: true } } } },
    },
  });
  if (!project) return null;
  const isOwner = user?.id === project.ownerId;
  const isAdmin = user?.role === "ADMIN";
  const visible = (VISIBLE as readonly string[]).includes(project.status);
  if (!visible && !isOwner && !isAdmin) return null;
  // Someone the user blocked: their project is hidden and so are their questions on other projects.
  const blocked = isAdmin ? [] : await blockedIds(user?.id);
  if (blocked.includes(project.ownerId)) return null;
  if (blocked.length) project.questions = project.questions.filter((q) => !blocked.includes(q.askerId));

  const [agg, mine, intro, saved, profile] = await Promise.all([
    db.interest.aggregate({ where: { projectId: id }, _sum: { amount: true }, _count: true }),
    user ? db.interest.findUnique({ where: { projectId_investorId: { projectId: id, investorId: user.id } } }) : null,
    user ? db.introRequest.findUnique({ where: { projectId_fromId: { projectId: id, fromId: user.id } } }) : null,
    user ? db.savedProject.findUnique({ where: { userId_projectId: { userId: user.id, projectId: id } } }) : null,
    user?.role === "INVESTOR" ? db.investorProfile.findUnique({ where: { userId: user.id } }) : null,
  ]);
  return {
    project: { ...project, badges: project.badges.map((b) => b.kind) },
    visible,
    isOwner,
    // Signed-in people can report or block content that isn't theirs.
    canReport: !!user && !isOwner,
    pledged: agg._sum.amount ?? 0,
    investors: agg._count,
    myInterest: mine?.amount ?? null,
    introSent: !!intro,
    saved: !!saved,
    match: profile ? matchScore(profile, project) : null,
  };
}
