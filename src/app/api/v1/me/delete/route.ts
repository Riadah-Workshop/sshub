import { body, respond, withUser } from "@/lib/api/http";
import { deleteAccount } from "@/lib/services/account";

// POST { password, confirm: true } -> {}. Deletes the account and its data for good
// (see deleteAccount in src/lib/services/account.ts). Every session ends with it.
export async function POST(request: Request) {
  return withUser(request, async (u) => respond(await deleteAccount(u.id, await body(request))));
}
