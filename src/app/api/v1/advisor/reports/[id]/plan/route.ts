import { body, respond, withUser } from "@/lib/api/http";
import { startPlan } from "@/lib/services/advisor";

// POST { start: "YYYY-MM-DD" } -> starts following the plan (dates each step).
export async function POST(request: Request, ctx: RouteContext<"/api/v1/advisor/reports/[id]/plan">) {
  const { id } = await ctx.params;
  return withUser(request, async (u) => respond(await startPlan(u, id, await body(request))));
}
