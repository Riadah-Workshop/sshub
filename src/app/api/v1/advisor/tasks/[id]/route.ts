import { body, respond, withUser } from "@/lib/api/http";
import { updateTask } from "@/lib/services/advisor";

// POST { status?, note? } -> updates a plan step.
export async function POST(request: Request, ctx: RouteContext<"/api/v1/advisor/tasks/[id]">) {
  const { id } = await ctx.params;
  return withUser(request, async (u) => respond(await updateTask(u, id, await body(request))));
}
