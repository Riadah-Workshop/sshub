import { ok, withUser } from "@/lib/api/http";
import { sharedWithMe } from "@/lib/services/advisor";

// GET -> reports that project owners shared with the signed-in investor.
export async function GET(request: Request) {
  return withUser(request, async (u) => ok({ reports: await sharedWithMe(u) }));
}
