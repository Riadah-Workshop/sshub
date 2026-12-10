import { NextResponse, type NextRequest } from "next/server";

const locales = ["ar", "en", "tr", "de"];
const defaultLocale = "ar";

// Pick the visitor's first supported language from Accept-Language, else Arabic.
function preferredLocale(request: NextRequest): string {
  const header = request.headers.get("accept-language") ?? "";
  const tags = header
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { lang: tag.toLowerCase().split("-")[0], q: q ? Number(q) : 1 };
    })
    .sort((a, b) => b.q - a.q);
  return tags.find((t) => locales.includes(t.lang))?.lang ?? defaultLocale;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasLocale = locales.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
  if (hasLocale) return;
  request.nextUrl.pathname = `/${preferredLocale(request)}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(request.nextUrl);
}

export const config = {
  // Skip Next internals, the API, the brand folder and files with an extension (favicon, images).
  matcher: ["/((?!_next|api|brand|.*\\..*).*)"],
};
