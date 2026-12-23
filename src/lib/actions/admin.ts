"use server";

import { refresh } from "next/cache";
import { getCurrentUser } from "@/lib/auth/dal";
import { str } from "@/lib/forms";
import { approveProfessional, reviewProject, toggleSetting, type SettingKey } from "@/lib/services/admin";
import { resolveReport } from "@/lib/services/moderation";

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") throw new Error("Forbidden");
  return user;
}

export async function reviewProjectAction(projectId: string, fd: FormData) {
  const admin = await requireAdmin();
  await reviewProject(admin, projectId, str(fd, "decision"), str(fd, "note"));
  refresh();
}

export async function approveProfessionalAction(userId: string) {
  const admin = await requireAdmin();
  await approveProfessional(admin, userId);
  refresh();
}

export async function toggleSettingAction(key: SettingKey) {
  const admin = await requireAdmin();
  await toggleSetting(admin, key);
  refresh();
}

export async function resolveReportAction(reportId: string, fd: FormData) {
  const admin = await requireAdmin();
  await resolveReport(admin, reportId, str(fd, "decision"));
  refresh();
}
