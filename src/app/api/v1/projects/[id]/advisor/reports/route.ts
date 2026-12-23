import { body, respond, withUser } from "@/lib/api/http";
import { requestReport } from "@/lib/services/advisor";

// POST { locale, aiConsent } (aiConsent: true the first time, to agree to AI processing) -> starts writing a report (202). Poll GET /api/v1/advisor/reports/{id} until it is READY or FAILED.
export async function POST(request: Request, ctx: RouteContext<"/api/v1/projects/[id]/advisor/reports">) {
  const { id } = await ctx.params;
  return withUser(request, async (u) => {
    const b = await body(request);
    return respond(await requestReport(u, id, b.locale, b.aiConsent), 202);
  });
}
