import { ok, withUser } from "@/lib/api/http";
import { getAdminOverview } from "@/lib/data/account";

// GET -> { stats, queue, professionals, settings, audit }. Admins only.
export async function GET(request: Request) {
  return withUser(request, async () => ok(await getAdminOverview()), ["ADMIN"]);
}
