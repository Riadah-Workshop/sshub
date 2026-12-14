import { body, clientKey, err, ok } from "@/lib/api/http";
import { issueMobileToken } from "@/lib/auth/session";
import { registerUser } from "@/lib/services/auth";
import { loadMe } from "../../me/load";

// POST { email, username, phone, password, country, city, role, ...profile, consents: [], locale }
// -> { token, expiresAt, user }
export async function POST(request: Request) {
  const raw = await body(request);
  const result = await registerUser(raw, typeof raw.locale === "string" ? raw.locale : "ar", clientKey(request));
  if (!result.ok) return err(result.error);
  const { token, expiresAt } = await issueMobileToken(result.userId);
  return ok({ token, expiresAt, user: await loadMe(result.userId) }, 201);
}
