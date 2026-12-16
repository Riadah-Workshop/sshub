import { body, respond, withUser } from "@/lib/api/http";
import { requestLegalReview } from "@/lib/services/advisor";

// POST { lawyerId, message } -> asks an approved lawyer to review the draft agreement.
export async function POST(request: Request, ctx: RouteContext<"/api/v1/advisor/reports/[id]/legal">) {
  const { id } = await ctx.params;
  return withUser(request, async (u) => respond(await requestLegalReview(u, id, await body(request)), 201));
}
