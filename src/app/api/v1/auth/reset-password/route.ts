import { body, clientKey, respond } from "@/lib/api/http";
import { resetPassword } from "@/lib/services/recovery";

// POST { token, password } -> {}. Ends every session of the account; sign in again afterwards.
export async function POST(request: Request) {
  return respond(await resetPassword(await body(request), clientKey(request)));
}
