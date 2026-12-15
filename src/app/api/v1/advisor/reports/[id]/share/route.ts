import { body, respond, withUser } from "@/lib/api/http";
import { shareReport } from "@/lib/services/advisor";

// POST { userId, on } -> shares the report with (or hides it from) an interested investor.
export async function POST(request: Request, ctx: RouteContext<"/api/v1/advisor/reports/[id]/share">) {
  const { id } = await ctx.params;
  return withUser(request, async (u) => respond(await shareReport(u, id, await body(request))));
}
