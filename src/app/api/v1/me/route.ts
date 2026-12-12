import { ok, withUser } from "@/lib/api/http";
import { loadMe } from "./load";

// GET -> { user }
export async function GET(request: Request) {
  return withUser(request, async (u) => ok({ user: await loadMe(u.id) }));
}
