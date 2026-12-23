import { body, respond, withUser } from "@/lib/api/http";
import { reportContent } from "@/lib/services/moderation";

// POST { reason, details? } -> reports the question to the administrators.
export async function POST(request: Request, ctx: RouteContext<"/api/v1/questions/[id]/report">) {
  const { id } = await ctx.params;
  return withUser(request, async (u) => respond(await reportContent(u, "QUESTION", id, await body(request)), 201));
}
