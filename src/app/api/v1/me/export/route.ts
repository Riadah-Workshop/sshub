import { err, withUser } from "@/lib/api/http";
import { exportAccountData } from "@/lib/services/account";

// GET -> everything stored about the user, as JSON.
export async function GET(request: Request) {
  return withUser(request, async (u) => {
    const data = await exportAccountData(u.id);
    if (!data) return err("notFound");
    return Response.json(data, { headers: { "Cache-Control": "no-store" } });
  });
}
