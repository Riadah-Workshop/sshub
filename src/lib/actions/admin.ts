"use server";

import { refresh } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/dal";
import { str } from "@/lib/forms";
import { reviewSchema } from "@/lib/validation";

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") throw new Error("Forbidden");
  return user;
}

export async function reviewProjectAction(projectId: string, fd: FormData) {
  const admin = await requireAdmin();
  const parsed = reviewSchema.safeParse({ decision: str(fd, "decision"), note: str(fd, "note") });
  if (!parsed.success) return;
  const { decision, note } = parsed.data;
  const status = decision === "approve" ? "PUBLISHED" : decision === "changes" ? "CHANGES_REQUESTED" : "REJECTED";
  await db.project.update({
    where: { id: projectId },
    data: { status, reviewNote: note ?? null, ...(status === "PUBLISHED" && { publishedAt: new Date() }) },
  });
  await db.auditLog.create({
    data: { actorId: admin.id, action: `project.${decision}`, targetType: "Project", targetId: projectId, detail: note },
  });
  refresh();
}

export async function approveProfessionalAction(userId: string) {
  const admin = await requireAdmin();
  await db.user.update({
    where: { id: userId, role: { in: ["ADVISOR", "LAWYER"] } },
    data: { status: "ACTIVE", professionalProfile: { update: { approvedAt: new Date() } } },
  });
  await db.auditLog.create({ data: { actorId: admin.id, action: "user.approveProfessional", targetType: "User", targetId: userId } });
  refresh();
}

const SETTING_KEYS = ["flagBanner", "visitorTour", "accountGuide"] as const;

export async function toggleSettingAction(key: (typeof SETTING_KEYS)[number]) {
  const admin = await requireAdmin();
  if (!SETTING_KEYS.includes(key)) return;
  const current = await db.siteSettings.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} });
  const value = !current[key];
  await db.siteSettings.update({ where: { id: 1 }, data: { [key]: value } });
  await db.auditLog.create({
    data: { actorId: admin.id, action: "settings.toggle", targetType: "SiteSettings", targetId: key, detail: String(value) },
  });
  refresh();
}
