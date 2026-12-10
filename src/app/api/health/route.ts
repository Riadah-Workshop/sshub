import { connection } from "next/server";
import { db } from "@/lib/db";

// Used by Coolify (or any host) to check the app and its database are up.
export async function GET() {
  await connection();
  try {
    await db.$queryRaw`SELECT 1`;
    return Response.json({ status: "ok" });
  } catch {
    return Response.json({ status: "database unavailable" }, { status: 503 });
  }
}
