import "server-only";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import type { Role } from "@/generated/prisma/enums";
import { readSessionUserId } from "./session";

export type CurrentUser = {
  id: string;
  username: string;
  role: Role;
  status: "ACTIVE" | "PENDING_APPROVAL" | "SUSPENDED";
  verificationLevel: number;
};

// Data Access Layer: the only place that turns a session cookie into a user.
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const userId = await readSessionUserId();
  if (!userId) return null;
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { id: true, username: true, role: true, status: true, verificationLevel: true },
  });
  if (!user || user.status === "SUSPENDED") return null;
  return user;
}

export async function requireUser(lang: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/${lang}/login`);
  return user;
}

export async function requireRole(lang: string, roles: Role[]): Promise<CurrentUser> {
  const user = await requireUser(lang);
  if (!roles.includes(user.role)) redirect(`/${lang}/dashboard`);
  return user;
}
