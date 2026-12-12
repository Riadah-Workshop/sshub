import { body, respond, withUser } from "@/lib/api/http";
import { askQuestion } from "@/lib/services/projects";

// POST { body } -> public question on the project.
export async function POST(request: Request, ctx: RouteContext<"/api/v1/projects/[id]/questions">) {
  const { id } = await ctx.params;
  return withUser(request, async (u) => respond(await askQuestion(u, id, (await body(request)).body), 201));
}
