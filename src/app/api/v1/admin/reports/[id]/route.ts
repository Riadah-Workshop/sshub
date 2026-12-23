import { body, respond, withUser } from "@/lib/api/http";
import { resolveReport } from "@/lib/services/moderation";

// POST { decision: "dismiss" | "remove" } -> settles a report. Admins only.
export async function POST(request: Request, ctx: RouteContext<"/api/v1/admin/reports/[id]">) {
  const { id } = await ctx.params;
  return withUser(request, async (u) => respond(await resolveReport(u, id, (await body(request)).decision)), ["ADMIN"]);
}
