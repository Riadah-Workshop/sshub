import { body, respond, withUser } from "@/lib/api/http";
import { requestEmailChange } from "@/lib/services/account";

// POST { email, password } -> {}. Emails a confirmation link to the new address; the address
// changes when it is opened (POST /api/v1/auth/confirm-email or the website's /confirm-email page).
export async function POST(request: Request) {
  return withUser(request, async (u) => respond(await requestEmailChange(u.id, await body(request))));
}
