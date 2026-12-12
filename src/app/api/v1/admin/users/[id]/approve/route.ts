import { respond, withUser } from "@/lib/api/http";
import { approveProfessional } from "@/lib/services/admin";

// POST -> activates a consultant or lawyer account.
export async function POST(request: Request, ctx: RouteContext<"/api/v1/admin/users/[id]/approve">) {
  const { id } = await ctx.params;
  return withUser(request, async (u) => respond(await approveProfessional(u, id)), ["ADMIN"]);
}
