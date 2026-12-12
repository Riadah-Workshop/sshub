import { ok, withUser } from "@/lib/api/http";
import { getDashboard } from "@/lib/data/account";

// GET -> { myProjects, pendingQuestions, interests, saved } for the signed-in user.
export async function GET(request: Request) {
  return withUser(request, async (u) => ok(await getDashboard(u)));
}
