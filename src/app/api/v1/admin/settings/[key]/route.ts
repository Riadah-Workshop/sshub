import { respond, withUser } from "@/lib/api/http";
import { toggleSetting } from "@/lib/services/admin";

// POST -> toggles flagBanner, visitorTour or accountGuide; returns { value }.
export async function POST(request: Request, ctx: RouteContext<"/api/v1/admin/settings/[key]">) {
  const { key } = await ctx.params;
  return withUser(request, async (u) => respond(await toggleSetting(u, key)), ["ADMIN"]);
}
