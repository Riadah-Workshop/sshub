import { body, respond, withUser } from "@/lib/api/http";
import { reviewProject } from "@/lib/services/admin";

// POST { decision: "approve" | "changes" | "reject", note? }
export async function POST(request: Request, ctx: RouteContext<"/api/v1/admin/projects/[id]/review">) {
  const { id } = await ctx.params;
  return withUser(request, async (u) => {
    const b = await body(request);
    return respond(await reviewProject(u, id, b.decision, b.note));
  }, ["ADMIN"]);
}
