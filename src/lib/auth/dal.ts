import "server-only";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import type { Role } from "@/generated/prisma/enums";
import { readBearerUserId, readSessionUserId } from "./session";

export type CurrentUser = {
  id: string;
  username: string;
  role: Role;
  status: "ACTIVE" | "PENDING_APPROVAL" | "SUSPENDED";
  verificationLevel: number;
  email: string;
  emailVerified: boolean;
};

async function loadUser(userId: string | null): Promise<CurrentUser | null> {
  if (!userId) return null;
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { id: true, username: true, role: true, status: true, verificationLevel: true, email: true, emailVerifiedAt: true },
  });
  if (!user || user.status === "SUSPENDED") return null;
  const { emailVerifiedAt, ...rest } = user;
  return { ...rest, emailVerified: emailVerifiedAt !== null };
}

// Data Access Layer: the only place that turns a session cookie (web) or a
// bearer token (mobile API) into a user.
export async function getCurrentUser(): Promise<CurrentUser | null> {
  return loadUser(await readSessionUserId());
}

export async function getApiUser(request: Request): Promise<CurrentUser | null> {
  return loadUser(await readBearerUserId(request));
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
