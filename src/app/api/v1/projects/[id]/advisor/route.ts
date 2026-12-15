import { respond, withUser } from "@/lib/api/http";
import { getAdvisor } from "@/lib/services/advisor";

// GET -> the owner's advisor page: questionnaire, first estimate, latest report, lawyers and investors to share with.
export async function GET(request: Request, ctx: RouteContext<"/api/v1/projects/[id]/advisor">) {
  const { id } = await ctx.params;
  return withUser(request, async (u) => respond(await getAdvisor(u, id)));
}
