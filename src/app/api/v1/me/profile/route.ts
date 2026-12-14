import { body, err, ok, withUser } from "@/lib/api/http";
import { updateProfile } from "@/lib/services/account";
import { loadMe } from "../load";

// POST { username, phone, country, city } -> { user }
export async function POST(request: Request) {
  return withUser(request, async (u) => {
    const result = await updateProfile(u.id, await body(request));
    if (!result.ok) return err(result.error);
    return ok({ user: await loadMe(u.id) });
  });
}
