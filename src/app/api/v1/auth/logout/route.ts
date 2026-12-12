import { ok } from "@/lib/api/http";
import { revokeBearer } from "@/lib/auth/session";

// POST -> revokes the bearer token used for this request.
export async function POST(request: Request) {
  await revokeBearer(request);
  return ok();
}
