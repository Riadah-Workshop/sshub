import "server-only";
import { db } from "@/lib/db";
import type { CurrentUser } from "@/lib/auth/dal";
import { reviewSchema } from "@/lib/validation";
import { fail, s, type Result } from "./common";

export const SETTING_KEYS = ["flagBanner", "visitorTour", "accountGuide"] as const;
export type SettingKey = (typeof SETTING_KEYS)[number];

export async function reviewProject(admin: CurrentUser, projectId: string, decision: unknown, note: unknown): Promise<Result> {
  if (admin.role !== "ADMIN") return fail("forbidden");
  const parsed = reviewSchema.safeParse({ decision: s(decision), note: s(note) });
  if (!parsed.success) return fail("invalid");
  const exists = await db.project.findUnique({ where: { id: projectId }, select: { id: true } });
  if (!exists) return fail("notFound");
  const { decision: d, note: n } = parsed.data;
  const status = d === "approve" ? "PUBLISHED" : d === "changes" ? "CHANGES_REQUESTED" : "REJECTED";
  await db.project.update({
    where: { id: projectId },
    data: { status, reviewNote: n ?? null, ...(status === "PUBLISHED" && { publishedAt: new Date() }) },
  });
  await db.auditLog.create({ data: { actorId: admin.id, action: `project.${d}`, targetType: "Project", targetId: projectId, detail: n } });
  return { ok: true };
}

export async function approveProfessional(admin: CurrentUser, userId: string): Promise<Result> {
  if (admin.role !== "ADMIN") return fail("forbidden");
  const target = await db.user.findFirst({ where: { id: userId, role: { in: ["ADVISOR", "LAWYER"] } }, select: { id: true } });
  if (!target) return fail("notFound");
  await db.user.update({
    where: { id: userId },
    data: { status: "ACTIVE", professionalProfile: { update: { approvedAt: new Date() } } },
  });
  await db.auditLog.create({ data: { actorId: admin.id, action: "user.approveProfessional", targetType: "User", targetId: userId } });
  return { ok: true };
}

export async function toggleSetting(admin: CurrentUser, key: string): Promise<Result<{ value: boolean }>> {
  if (admin.role !== "ADMIN") return fail("forbidden");
  if (!(SETTING_KEYS as readonly string[]).includes(key)) return fail("invalid");
  const k = key as SettingKey;
  const current = await db.siteSettings.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} });
  const value = !current[k];
  await db.siteSettings.update({ where: { id: 1 }, data: { [k]: value } });
  await db.auditLog.create({ data: { actorId: admin.id, action: "settings.toggle", targetType: "SiteSettings", targetId: k, detail: String(value) } });
  return { ok: true, value };
}
