import { body, respond, withUser } from "@/lib/api/http";
import { saveIntake } from "@/lib/services/advisor";

// POST { ...answers } -> saves the advisor questionnaire.
export async function POST(request: Request, ctx: RouteContext<"/api/v1/projects/[id]/advisor/intake">) {
  const { id } = await ctx.params;
  return withUser(request, async (u) => respond(await saveIntake(u, id, await body(request))));
}
