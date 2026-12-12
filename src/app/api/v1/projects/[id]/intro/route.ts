import { respond, withUser } from "@/lib/api/http";
import { requestIntro } from "@/lib/services/projects";

// POST -> introduction request to the owner (verified investors only).
export async function POST(request: Request, ctx: RouteContext<"/api/v1/projects/[id]/intro">) {
  const { id } = await ctx.params;
  return withUser(request, async (u) => respond(await requestIntro(u, id)));
}
