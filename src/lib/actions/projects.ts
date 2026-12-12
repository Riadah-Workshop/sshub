"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/dal";
import { bool, str, type FormState } from "@/lib/forms";
import { isLocale } from "@/lib/i18n/config";
import {
  answerQuestion,
  askQuestion,
  createProject,
  requestIntro,
  setInterest,
  toggleSave,
} from "@/lib/services/projects";

const FIELDS = [
  "title", "summary", "description", "sector", "governorate", "city", "stage", "capitalRequired",
  "partnerType", "dealForm", "offerText", "exitPlan", "risksText", "debtsDisclosure",
  "foundedYear", "employees", "premises",
] as const;

export async function createProjectAction(lang: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "generic" };
  const raw: Record<string, unknown> = Object.fromEntries(FIELDS.map((k) => [k, str(fd, k)]));
  raw.licensed = bool(fd, "licensed");
  raw.milestones = [0, 1, 2].map((i) => ({
    title: str(fd, `m_title_${i}`),
    amount: str(fd, `m_amount_${i}`),
    condition: str(fd, `m_condition_${i}`),
  }));
  const result = await createProject(user, raw);
  if (!result.ok) return { error: result.error === "forbidden" ? "generic" : result.error };
  redirect(`/${isLocale(lang) ? lang : "ar"}/dashboard`);
}

export async function toggleSaveAction(projectId: string) {
  const user = await getCurrentUser();
  if (!user) return;
  await toggleSave(user, projectId);
  refresh();
}

export async function registerInterestAction(projectId: string, fd: FormData) {
  const user = await getCurrentUser();
  if (!user) return;
  await setInterest(user, projectId, str(fd, "amount"));
  refresh();
}

export async function requestIntroAction(projectId: string) {
  const user = await getCurrentUser();
  if (!user) return;
  await requestIntro(user, projectId);
  refresh();
}

export async function askQuestionAction(projectId: string, fd: FormData) {
  const user = await getCurrentUser();
  if (!user) return;
  await askQuestion(user, projectId, str(fd, "body"));
  refresh();
}

export async function answerQuestionAction(questionId: string, fd: FormData) {
  const user = await getCurrentUser();
  if (!user) return;
  await answerQuestion(user, questionId, str(fd, "answer"));
  refresh();
}
