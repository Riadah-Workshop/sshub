import { respond, withUser } from "@/lib/api/http";
import { unblock } from "@/lib/services/moderation";

// POST -> unblocks the user with this id (from GET /api/v1/blocks).
export async function POST(request: Request, ctx: RouteContext<"/api/v1/blocks/[id]/remove">) {
  const { id } = await ctx.params;
  return withUser(request, async (u) => respond(await unblock(u, id)));
}
