import { connection } from "next/server";
import { getSiteSettings } from "@/lib/settings";

// Wavy ribbon of the flag of the Syrian Arab Republic: three equal stripes
// (green, white, black) with three red five-pointed stars on the white stripe.
// It sits behind the footer's top edge. Admins switch it off in Admin > Interface settings.

function edge(y: number, a = 14) {
  return `C240 ${y - a} 480 ${y + a} 720 ${y} C960 ${y - a} 1200 ${y - a} 1440 ${y}`;
}
function reverseEdge(y: number, a = 14) {
  return `C1200 ${y - a} 960 ${y - a} 720 ${y} C480 ${y + a} 240 ${y - a} 0 ${y}`;
}
function band(y0: number, y1: number) {
  return `M0 ${y0} ${edge(y0)} L1440 ${y1} ${reverseEdge(y1)} Z`;
}

const STAR = "M12 2.5l2.47 6.1 6.53.38-5.04 4.17 1.64 6.35L12 15.9l-5.6 3.6 1.64-6.35L3 8.98l6.53-.38z";

export async function FlagBand({ label }: { label: string }) {
  await connection(); // read the switch on every request
  const settings = await getSiteSettings();
  if (!settings.flagBanner) return null;
  return (
    <div
      role="img"
      aria-label={label}
      className="pointer-events-none relative z-0 -mb-[30px] mt-6 h-24 w-full drop-shadow-[0_-6px_14px_rgba(2,29,87,0.12)]"
    >
      <svg aria-hidden viewBox="0 0 1440 96" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id="flag-sheen" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.16" stopColor="#fff" stopOpacity="0.16" />
            <stop offset="0.34" stopColor="#000" stopOpacity="0.1" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.12" />
            <stop offset="0.68" stopColor="#000" stopOpacity="0.1" />
            <stop offset="0.84" stopColor="#fff" stopOpacity="0.16" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path fill="#007A3D" d={band(12, 36)} />
        <path fill="#FFFFFF" d={band(36, 60)} />
        <path fill="#000000" d={band(60, 84)} />
        <path fill="url(#flag-sheen)" d={band(12, 84)} />
      </svg>
      <div className="absolute inset-x-0 top-[41px] flex justify-center gap-[22px]">
        {[0, 1, 2].map((i) => (
          <svg key={i} aria-hidden width="14" height="14" viewBox="0 0 24 24">
            <path fill="#CE1126" d={STAR} />
          </svg>
        ))}
      </div>
    </div>
  );
}
