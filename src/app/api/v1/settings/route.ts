import { connection } from "next/server";
import { ok } from "@/lib/api/http";
import { getSiteSettings } from "@/lib/settings";

// GET -> public interface switches (flag ribbon, tours), readable without signing in.
export async function GET() {
  await connection();
  const s = await getSiteSettings();
  return ok({ settings: { flagBanner: s.flagBanner, visitorTour: s.visitorTour, accountGuide: s.accountGuide } });
}
