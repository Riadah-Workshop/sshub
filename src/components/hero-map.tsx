import type { Dictionary } from "@/lib/i18n/dictionaries";

// Diaspora cities (outline dots) linked by arcs to Syrian governorates (lime dots).
// The map is schematic, not geographic.
const ARCS = [
  "M70 70 Q250 -30 430 110",
  "M180 46 Q290 0 380 140",
  "M36 160 Q235 60 430 190",
  "M60 250 Q240 165 420 250",
  "M110 340 Q275 245 440 315",
  "M230 300 Q335 250 440 315",
  "M180 46 Q270 70 362 196",
];
const TRAVELLERS = [ARCS[0], ARCS[3], ARCS[4]];
const ABROAD = [
  { key: "berlin", x: 70, y: 70, ly: 96 },
  { key: "istanbul", x: 180, y: 46, ly: 30 },
  { key: "toronto", x: 36, y: 160, ly: 186 },
  { key: "dubai", x: 60, y: 250, ly: 276 },
  { key: "riyadh", x: 110, y: 340, ly: 366 },
  { key: "amman", x: 230, y: 300, ly: 326 },
] as const;
const INSIDE = [
  { key: "aleppo", x: 430, y: 110, lx: 448, ly: 104, anchor: "start" },
  { key: "idlib", x: 380, y: 140, lx: 352, ly: 134, anchor: "end" },
  { key: "latakia", x: 362, y: 196, lx: 344, ly: 200, anchor: "end" },
  { key: "hama", x: 430, y: 190, lx: 448, ly: 194, anchor: "start" },
  { key: "homs", x: 420, y: 250, lx: 438, ly: 255, anchor: "start" },
  { key: "damascus", x: 440, y: 315, lx: 458, ly: 320, anchor: "start" },
] as const;

export function HeroMap({ dict }: { dict: Dictionary }) {
  return (
    <figure className="m-0 flex w-full max-w-[600px] flex-[1_1_420px] flex-col gap-3">
      {/* Arabic labels and an LTR coordinate system: keep the SVG itself LTR. */}
      <svg role="img" aria-label={dict.home.mapLabel} viewBox="0 0 560 400" className="block h-auto w-full" direction="ltr">
        <circle cx="420" cy="215" r="118" fill="rgba(183,226,54,0.06)" stroke="rgba(183,226,54,0.35)" strokeDasharray="3 6" />
        <g fill="none" stroke="#B7E236" strokeWidth="1.6" strokeLinecap="round" opacity="0.85">
          {ARCS.map((d, i) => (
            <path key={d} className="arc" pathLength={1} d={d} style={{ animationDelay: `${i * 0.15}s` }} />
          ))}
        </g>
        <g fill="#B7E236">
          {TRAVELLERS.map((d, i) => (
            <circle key={d} className="traveller" r="3.5" style={{ offsetPath: `path('${d}')`, animationDelay: `${2 + i * 1.3}s` }} />
          ))}
        </g>
        <g fill="#021D57" stroke="#C9D3EC" strokeWidth="1.6">
          {ABROAD.map((c, i) => (
            <circle key={c.key} className="node" cx={c.x} cy={c.y} r="5" style={{ animationDelay: `${i * 0.1}s` }} />
          ))}
        </g>
        <g fill="#B7E236">
          {INSIDE.map((c, i) => (
            <circle key={c.key} className="node" cx={c.x} cy={c.y} r="6.5" style={{ animationDelay: `${1.4 + i * 0.1}s` }} />
          ))}
        </g>
        <g fontSize="13" fill="#C9D3EC" fontFamily="inherit">
          {ABROAD.map((c) => (
            <text key={c.key} x={c.x} y={c.ly} textAnchor="middle">
              {dict.home.cities[c.key]}
            </text>
          ))}
        </g>
        <g fontSize="13" fontWeight="600" fill="#FFFFFF" fontFamily="inherit">
          {INSIDE.map((c) => (
            <text key={c.key} x={c.lx} y={c.ly} textAnchor={c.anchor}>
              {dict.labels.governorate[c.key]}
            </text>
          ))}
        </g>
      </svg>
      <figcaption className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-[#C9D3EC]">
        <span className="flex items-center gap-2">
          <span className="size-2.5 rounded-full border-[1.6px] border-[#C9D3EC]" />
          {dict.home.legendAbroad}
        </span>
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-full bg-lime" />
          {dict.home.legendInside}
        </span>
      </figcaption>
    </figure>
  );
}
