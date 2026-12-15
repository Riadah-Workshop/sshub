"use client";

import { useState, useTransition } from "react";
import { saveIntakeAction } from "@/lib/actions/advisor";
import type { Intake } from "@/lib/advisor/intake";
import type { Dictionary } from "@/lib/i18n/dictionaries";

type F = Dictionary["advisor"]["form"];
const input = "w-full rounded-xl border border-line bg-white px-3.5 py-3 text-base focus:border-navy";
const MONEY = ["landBuildingsValue", "machineryValue", "inventoryValue", "receivables", "cash", "debts"] as const;
const OPS = ["monthlyRevenue", "monthlyCosts", "bestMonthlyRevenue"] as const;

const EMPTY: Intake = {
  situation: "",
  goal: "",
  products: "",
  customers: "",
  knownCompetitors: "",
  landBuildingsValue: 0,
  machineryValue: 0,
  machineryCondition: "fair",
  inventoryValue: 0,
  receivables: 0,
  cash: 0,
  debts: 0,
  debtsDetail: "",
  monthlyRevenue: 0,
  monthlyCosts: 0,
  bestMonthlyRevenue: 0,
  capacityUtilization: 0,
  partnerRole: "capital",
  keepControl: "open",
  horizonYears: "3",
  extra: "",
};

function Choice<K extends string>({ label, value, options, onChange }: { label: string; value: K; options: Record<K, string>; onChange: (v: K) => void }) {
  return (
    <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
      <legend className="mb-2 font-medium text-slate-2">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(options) as K[]).map((k) => (
          <label key={k} className={`cursor-pointer rounded-full border px-4 py-2 text-sm ${value === k ? "border-navy bg-navy text-white" : "border-line bg-white text-slate-2"}`}>
            <input type="radio" className="sr-only" checked={value === k} onChange={() => onChange(k)} />
            {options[k]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function IntakeForm({ projectId, initial, f, errors }: { projectId: string; initial: Intake | null; f: F; errors: Record<string, string> }) {
  const [v, setV] = useState<Intake>(initial ?? EMPTY);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof Intake>(k: K, val: Intake[K]) => setV((p) => ({ ...p, [k]: val }));

  const text = (k: "situation" | "goal" | "products" | "customers" | "knownCompetitors" | "debtsDetail" | "extra", hint?: string, rows = 3) => (
    <label className="flex flex-col gap-1.5">
      <span className="font-medium text-slate-2">{f[k]}</span>
      <textarea className={input} rows={rows} value={v[k]} onChange={(e) => set(k, e.target.value)} maxLength={3000} />
      {hint && <span className="text-sm text-slate">{hint}</span>}
    </label>
  );
  const money = (k: (typeof MONEY)[number] | (typeof OPS)[number]) => (
    <label key={k} className="flex flex-col gap-1.5">
      <span className="font-medium text-slate-2">{f[k]}</span>
      <input
        className={input}
        inputMode="numeric"
        dir="ltr"
        value={v[k] ? String(v[k]) : ""}
        placeholder="0"
        onChange={(e) => set(k, Number(e.target.value.replace(/[^0-9]/g, "")) || 0)}
      />
    </label>
  );

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        setMsg(null);
        start(async () => {
          const r = await saveIntakeAction(projectId, v);
          setMsg(r.ok ? { ok: true, text: f.saved } : { ok: false, text: errors[r.error] ?? errors.generic });
        });
      }}
    >
      <fieldset className="m-0 flex flex-col gap-4 border-0 p-0">
        <legend className="mb-3 text-lg font-bold">{f.sectionSituation}</legend>
        {text("situation", f.situationHint, 4)}
        {text("goal", f.goalHint)}
        {text("products", undefined, 2)}
        {text("customers", undefined, 2)}
        {text("knownCompetitors", undefined, 2)}
      </fieldset>

      <fieldset className="m-0 flex flex-col gap-4 border-0 p-0">
        <legend className="mb-1 text-lg font-bold">{f.sectionAssets}</legend>
        <p className="m-0 text-sm text-slate">{f.usd}</p>
        <div className="grid gap-4 sm:grid-cols-2">{MONEY.map(money)}</div>
        <Choice label={f.machineryCondition} value={v.machineryCondition} options={f.conditions} onChange={(x) => set("machineryCondition", x)} />
        {text("debtsDetail", undefined, 2)}
      </fieldset>

      <fieldset className="m-0 flex flex-col gap-4 border-0 p-0">
        <legend className="mb-3 text-lg font-bold">{f.sectionOperations}</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          {OPS.map(money)}
          <label className="flex flex-col gap-1.5">
            <span className="font-medium text-slate-2">{f.capacityUtilization}</span>
            <input
              className={input}
              inputMode="numeric"
              dir="ltr"
              value={v.capacityUtilization ? String(v.capacityUtilization) : ""}
              placeholder="0"
              onChange={(e) => set("capacityUtilization", Math.min(100, Number(e.target.value.replace(/[^0-9]/g, "")) || 0))}
            />
          </label>
        </div>
      </fieldset>

      <fieldset className="m-0 flex flex-col gap-4 border-0 p-0">
        <legend className="mb-3 text-lg font-bold">{f.sectionPartner}</legend>
        <Choice label={f.partnerRole} value={v.partnerRole} options={f.partnerRoles} onChange={(x) => set("partnerRole", x)} />
        <Choice label={f.keepControl} value={v.keepControl} options={f.keepControlOptions} onChange={(x) => set("keepControl", x)} />
        <Choice label={f.horizonYears} value={v.horizonYears} options={f.horizons} onChange={(x) => set("horizonYears", x)} />
        {text("extra", undefined, 2)}
      </fieldset>

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className="rounded-xl bg-navy px-6 py-3 font-semibold text-white disabled:opacity-60">
          {f.save}
        </button>
        {msg && (
          <p role="status" className={`m-0 ${msg.ok ? "text-ok" : "text-danger"}`}>
            {msg.text}
          </p>
        )}
      </div>
    </form>
  );
}
