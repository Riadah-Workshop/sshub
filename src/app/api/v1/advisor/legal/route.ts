import { ok, withUser } from "@/lib/api/http";
import { legalQueue } from "@/lib/services/advisor";

// GET -> the signed-in lawyer's agreement review requests.
export async function GET(request: Request) {
  return withUser(request, async (u) => ok({ reviews: await legalQueue(u) }), ["LAWYER"]);
}
