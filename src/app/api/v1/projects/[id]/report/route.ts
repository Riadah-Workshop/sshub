import { body, respond, withUser } from "@/lib/api/http";
import { reportContent } from "@/lib/services/moderation";

// POST { reason, details? } -> reports the project to the administrators.
export async function POST(request: Request, ctx: RouteContext<"/api/v1/projects/[id]/report">) {
  const { id } = await ctx.params;
  return withUser(request, async (u) => respond(await reportContent(u, "PROJECT", id, await body(request)), 201));
}
