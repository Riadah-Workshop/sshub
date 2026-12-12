import { body, respond, withUser } from "@/lib/api/http";
import { setInterest } from "@/lib/services/projects";

// POST { amount } -> non-binding interest (investors only).
export async function POST(request: Request, ctx: RouteContext<"/api/v1/projects/[id]/interest">) {
  const { id } = await ctx.params;
  return withUser(request, async (u) => respond(await setInterest(u, id, (await body(request)).amount)));
}
