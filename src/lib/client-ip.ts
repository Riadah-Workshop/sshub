import "server-only";

// How many reverse proxies sit in front of the app and append to X-Forwarded-For.
// Coolify's Traefik is one. Add one for each proxy in front of it (for example 2 behind Cloudflare).
function trustedProxyCount() {
  const n = Number.parseInt(process.env.TRUSTED_PROXY_COUNT ?? "", 10);
  return Number.isInteger(n) && n >= 1 ? n : 1;
}

// The client's IP address, as seen by the nearest trusted proxy.
// The left of X-Forwarded-For is whatever the client sent and can be faked, so read it from the
// right: each trusted proxy appends the address it received the request from.
export function clientIp(headers: Pick<Headers, "get">): string {
  const forwarded = headers
    .get("x-forwarded-for")
    ?.split(",")
    .map((ip) => ip.trim())
    .filter(Boolean);
  if (forwarded?.length) return forwarded[Math.max(0, forwarded.length - trustedProxyCount())];
  return headers.get("x-real-ip")?.trim() || "unknown";
}
