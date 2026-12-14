import { respond, withUser } from "@/lib/api/http";
import { bearerToken } from "@/lib/auth/session";
import { signOutOtherDevices } from "@/lib/services/account";

// POST -> { count }. Signs out every other device (website and app), keeping this one.
export async function POST(request: Request) {
  return withUser(request, async (u) => respond(await signOutOtherDevices(u.id, bearerToken(request))));
}
