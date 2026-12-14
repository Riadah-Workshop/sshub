import { body, respond } from "@/lib/api/http";
import { verifyEmail } from "@/lib/services/recovery";

// POST { token } -> {}
export async function POST(request: Request) {
  return respond(await verifyEmail(await body(request)));
}
