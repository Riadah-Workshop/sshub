import { body, respond, withUser } from "@/lib/api/http";
import { updateLegalReview } from "@/lib/services/advisor";

// POST { status: IN_REVIEW | DONE | DECLINED, notes } -> the lawyer's reply.
export async function POST(request: Request, ctx: RouteContext<"/api/v1/advisor/legal/[id]">) {
  const { id } = await ctx.params;
  return withUser(request, async (u) => respond(await updateLegalReview(u, id, await body(request))), ["LAWYER"]);
}
