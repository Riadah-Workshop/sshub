import { respond, withUser } from "@/lib/api/http";
import { toggleSave } from "@/lib/services/projects";

// POST -> { saved } (toggles)
export async function POST(request: Request, ctx: RouteContext<"/api/v1/projects/[id]/save">) {
  const { id } = await ctx.params;
  return withUser(request, async (u) => respond(await toggleSave(u, id)));
}
