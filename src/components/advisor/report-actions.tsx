"use client";

import { useEffect, useState, useTransition } from "react";
import { refreshAction, requestReportAction } from "@/lib/actions/advisor";

export function GenerateButton({ projectId, lang, label, disabled, errors }: { projectId: string; lang: string; label: string; disabled?: boolean; errors: Record<string, string> }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={disabled || pending}
        className="rounded-xl bg-lime px-6 py-3.5 text-[17px] font-bold text-navy-deep disabled:opacity-50"
        onClick={() =>
          start(async () => {
            setErr(null);
            const r = await requestReportAction(projectId, lang);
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
