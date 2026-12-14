import { body, clientKey, respond } from "@/lib/api/http";
import { requestPasswordReset } from "@/lib/services/recovery";

// POST { email } -> {} (the same answer whether or not the email is registered)
export async function POST(request: Request) {
  return respond(await requestPasswordReset(await body(request), clientKey(request)));
}
