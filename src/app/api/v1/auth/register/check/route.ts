import { body, clientKey, respond } from "@/lib/api/http";
import { checkBasics } from "@/lib/services/auth";

// POST { email, username, phone, password, country, city } -> { ok: true } when the first sign-up step is acceptable.
// Errors: required, passwordShort, passwordWeak, emailTaken, usernameTaken, rateLimited. Nothing is saved.
export async function POST(request: Request) {
  return respond(await checkBasics(await body(request), clientKey(request)));
}
