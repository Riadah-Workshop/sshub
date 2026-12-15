import { body, respond, withUser } from "@/lib/api/http";
import { requestReport } from "@/lib/services/advisor";

// POST { locale } -> starts writing a report (202). Poll GET /api/v1/advisor/reports/{id} until it is READY or FAILED.
export async function POST(request: Request, ctx: RouteContext<"/api/v1/projects/[id]/advisor/reports">) {
  const { id } = await ctx.params;
  return withUser(request, async (u) => respond(await requestReport(u, id, (await body(request)).locale), 202));
}
