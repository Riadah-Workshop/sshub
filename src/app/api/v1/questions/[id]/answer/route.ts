import { body, respond, withUser } from "@/lib/api/http";
import { answerQuestion } from "@/lib/services/projects";

// POST { answer } -> the project owner answers a question.
export async function POST(request: Request, ctx: RouteContext<"/api/v1/questions/[id]/answer">) {
  const { id } = await ctx.params;
  return withUser(request, async (u) => respond(await answerQuestion(u, id, (await body(request)).answer)));
}
