import { body, respond, withUser } from "@/lib/api/http";
import { bearerToken } from "@/lib/auth/session";
import { changePassword } from "@/lib/services/account";

// POST { current, password } -> {}. Keeps this app's session and ends all the others.
export async function POST(request: Request) {
  return withUser(request, async (u) => respond(await changePassword(u.id, await body(request), bearerToken(request))));
}
