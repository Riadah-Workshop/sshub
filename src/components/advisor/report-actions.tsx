"use client";

import { useEffect, useState, useTransition } from "react";
import { refreshAction, requestReportAction } from "@/lib/actions/advisor";

// `consent` is set until the owner has agreed to AI processing: the report is not requested without the tick.
export function GenerateButton({
  projectId,
  lang,
  label,
  disabled,
  errors,
  consent,
}: {
  projectId: string;
  lang: string;
  label: string;
  disabled?: boolean;
  errors: Record<string, string>;
  consent?: { label: string; notice: string; privacy: string };
}) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const [agreed, setAgreed] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-3">
      {consent && (
        <div className="flex basis-full flex-col gap-2 rounded-2xl bg-mist p-4">
          <p className="m-0 text-sm text-slate-2">
            {consent.notice}{" "}
            <a href={`/${lang}/privacy`} className="text-navy underline">
              {consent.privacy}
            </a>
          </p>
          <label className="flex items-start gap-2.5 font-medium">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-1.5 size-4" />
            {consent.label}
          </label>
        </div>
      )}
      <button
        type="button"
        disabled={disabled || pending || (!!consent && !agreed)}
        className="rounded-xl bg-lime px-6 py-3.5 text-[17px] font-bold text-navy-deep disabled:opacity-50"
        onClick={() =>
          start(async () => {
            setErr(null);
            const r = await requestReportAction(projectId, lang, !!consent && agreed);
            if (!r.ok) setErr(errors[r.error] ?? errors.generic);
          })
        }
      >
        {label}
      </button>
      {err && (
        <p role="alert" className="m-0 text-danger">
          {err}
        </p>
      )}
    </div>
  );
}

// While a report is being written, refresh the page every few seconds.
export function ReportPoller({ every = 5000 }: { every?: number }) {
  useEffect(() => {
    const id = setInterval(() => void refreshAction(), every);
    return () => clearInterval(id);
  }, [every]);
  return null;
}
