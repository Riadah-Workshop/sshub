import "server-only";
import { getApiUser, type CurrentUser } from "@/lib/auth/dal";
import { clientIp } from "@/lib/client-ip";
import type { ErrorCode, Result } from "@/lib/services/common";

const STATUS: Partial<Record<ErrorCode, number>> = {
  unauthorized: 401,
  forbidden: 403,
  needsVerification: 403,
  notFound: 404,
  emailTaken: 409,
  usernameTaken: 409,
  wrongPassword: 403,
  adminDelete: 403,
  rateLimited: 429,
  advisorOff: 503,
  advisorBusy: 409,
  advisorLimit: 429,
  generic: 500,
};

export function ok(data: object = {}, status = 200) {
  return Response.json({ ok: true, ...data }, { status, headers: { "Cache-Control": "no-store" } });
}

export function err(error: ErrorCode) {
  return Response.json({ ok: false, error }, { status: STATUS[error] ?? 400, headers: { "Cache-Control": "no-store" } });
}

// Turn a service Result into a response.
export function respond<T extends object>(result: Result<T>, status = 200) {
  if (!result.ok) return err(result.error);
  const { ok: _ok, ...data } = result;
  return ok(data, status);
}

export async function body(request: Request): Promise<Record<string, unknown>> {
  try {
    const parsed: unknown = await request.json();
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export function clientKey(request: Request) {
  return clientIp(request.headers);
}

type Handler = (user: CurrentUser) => Promise<Response>;

// Runs `fn` only for a signed-in mobile user (and optionally only for some roles).
export async function withUser(request: Request, fn: Handler, roles?: CurrentUser["role"][]) {
  const user = await getApiUser(request);
  if (!user) return err("unauthorized");
  if (roles && !roles.includes(user.role)) return err("forbidden");
  return fn(user);
}
