"use server";

import { refresh } from "next/cache";
import { getCurrentUser } from "@/lib/auth/dal";
import type { Result } from "@/lib/services/common";
import {
  askAboutTask,
  requestLegalReview,
  requestReport,
  saveIntake,
  shareReport,
  startPlan,
  updateLegalReview,
  updateTask,
} from "@/lib/services/advisor";

// Thin wrappers for the website (cookie session). The app uses /api/v1/advisor/* with the same services.
async function run<T extends object>(fn: (u: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>) => Promise<Result<T>>): Promise<Result<T>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "unauthorized" };
  const r = await fn(user);
  if (r.ok) refresh();
  return r;
}

export async function saveIntakeAction(projectId: string, answers: Record<string, unknown>) {
  return run((u) => saveIntake(u, projectId, answers));
}

export async function requestReportAction(projectId: string, lang: string, aiConsent = false) {
  return run((u) => requestReport(u, projectId, lang, aiConsent));
}

export async function refreshAction() {
  refresh();
}

export async function shareReportAction(reportId: string, userId: string, on: boolean) {
  return run((u) => shareReport(u, reportId, { userId, on }));
}

export async function startPlanAction(reportId: string, start: string) {
  return run((u) => startPlan(u, reportId, { start }));
}

export async function updateTaskAction(taskId: string, change: { status?: string; note?: string }) {
  return run((u) => updateTask(u, taskId, change));
}

export async function askTaskAction(taskId: string, question: string) {
  return run((u) => askAboutTask(u, taskId, { question }));
}

export async function requestLegalAction(reportId: string, lawyerId: string, message: string) {
  return run((u) => requestLegalReview(u, reportId, { lawyerId, message }));
}

export async function updateLegalAction(reviewId: string, status: string, notes: string) {
  return run((u) => updateLegalReview(u, reviewId, { status, notes }));
}
