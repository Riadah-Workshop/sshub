import { body, respond } from "@/lib/api/http";
import { confirmEmailChange } from "@/lib/services/account";

// POST { token } -> {}
export async function POST(request: Request) {
  return respond(await confirmEmailChange(await body(request)));
}
