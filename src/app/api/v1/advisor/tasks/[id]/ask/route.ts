import { body, respond, withUser } from "@/lib/api/http";
import { askAboutTask } from "@/lib/services/advisor";

// POST { question } -> the advisor's answer about one plan step (takes a few seconds).
export async function POST(request: Request, ctx: RouteContext<"/api/v1/advisor/tasks/[id]/ask">) {
  const { id } = await ctx.params;
  return withUser(request, async (u) => respond(await askAboutTask(u, id, await body(request)), 201));
}
