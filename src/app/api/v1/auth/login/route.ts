import { body, clientKey, err, ok } from "@/lib/api/http";
import { issueMobileToken } from "@/lib/auth/session";
import { authenticate } from "@/lib/services/auth";
import { loadMe } from "../../me/load";

// POST { email, password } -> { token, expiresAt, user }
export async function POST(request: Request) {
  const result = await authenticate(await body(request), clientKey(request));
  if (!result.ok) return err(result.error);
  const { token, expiresAt } = await issueMobileToken(result.user.id);
  return ok({ token, expiresAt, user: await loadMe(result.user.id) });
}
