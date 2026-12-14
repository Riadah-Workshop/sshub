import { getCurrentUser } from "@/lib/auth/dal";
import { isLocale } from "@/lib/i18n/config";
import { exportAccountData } from "@/lib/services/account";

// GET -> the signed-in user's data as a JSON download ("Download my data" on the account page).
export async function GET(_request: Request, { params }: RouteContext<"/[lang]/account/export">) {
  const { lang } = await params;
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 303, headers: { Location: `/${isLocale(lang) ? lang : "ar"}/login` } });
  const data = await exportAccountData(user.id);
  if (!data) return new Response(null, { status: 404 });
  const day = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="sshub-data-${day}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
