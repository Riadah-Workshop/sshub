export function InterestBar({
  label,
  pledged,
  capital,
  footnote,
  thick = false,
}: {
  label: string;
  pledged: number;
  capital: number;
  footnote: string;
  thick?: boolean;
}) {
  const pct = capital > 0 ? Math.min(100, Math.round((pledged / capital) * 100)) : 0;
  return (
    <div className="flex flex-col gap-1.5 pt-1">
      <div className="flex justify-between gap-2 text-[13px]">
        <span className="text-slate">{label}</span>
        <span className="font-bold" dir="ltr">
          {pct}%
        </span>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label={label}
        className={`${thick ? "h-2.5" : "h-2"} overflow-hidden rounded-full bg-line-2`}
      >
        <div className="bar-fill h-full rounded-full bg-lime" style={{ width: `${pct}%` }} />
      </div>
      <div className="text-[13px] text-slate">{footnote}</div>
    </div>
  );
}
