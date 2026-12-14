import { respond, withUser } from "@/lib/api/http";
import { resendVerification } from "@/lib/services/recovery";

// POST -> {}. Sends the email confirmation link again (3 times an hour at most).
export async function POST(request: Request) {
  return withUser(request, async (u) => respond(await resendVerification(u.id)));
}
