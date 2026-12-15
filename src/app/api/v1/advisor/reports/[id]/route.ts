import { respond, withUser } from "@/lib/api/http";
import { getReport } from "@/lib/services/advisor";

// GET -> a report, for its owner, an investor it was shared with, or the lawyer asked to review it.
export async function GET(request: Request, ctx: RouteContext<"/api/v1/advisor/reports/[id]">) {
  const { id } = await ctx.params;
  return withUser(request, async (u) => respond(await getReport(u, id)));
}
