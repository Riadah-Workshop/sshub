"use client";

import { createProjectAction } from "@/lib/actions/projects";
import { DEAL_FORMS, GOVERNORATES, PARTNER_TYPES, SECTORS, STAGES } from "@/lib/constants";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { useFormAction } from "./use-form-action";
import { SubmitButton } from "./submit-button";
import { field, fieldWide, input, textarea } from "./auth/styles";

type Props = {
  lang: string;
  t: Dictionary["newProject"];
  labels: Dictionary["labels"];
  errors: Dictionary["auth"]["errors"];
  premises: Dictionary["project"]["premisesValue"];
};

export function NewProjectForm({ lang, t, labels, errors, premises }: Props) {
  const { state, onSubmit, pending } = useFormAction(createProjectAction.bind(null, lang));
  const select = (name: string, label: string, options: [string, string][], required = true) => (
    <label className={fieldWide}>
      {label}
      <select name={name} required={required} defaultValue="" className={input}>
        <option value="" disabled={required}>
          —
        </option>
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
  const message =
    state?.error === "milestonesSum" || state?.error === "debts"
      ? t.errors[state.error]
      : state?.error
        ? (errors[state.error as keyof typeof errors] ?? errors.generic)
        : null;

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5 rounded-[22px] border border-line bg-white p-6">
      <div className="flex flex-wrap gap-3.5">
        <label className={fieldWide}>
          {t.name}
          <input name="title" required maxLength={120} className={input} />
        </label>
        <label className={fieldWide}>
          {t.summary}
          <input name="summary" required maxLength={200} className={input} />
        </label>
      </div>
      <label className={field}>
        {t.description}
        <textarea name="description" required maxLength={5000} className={`${textarea} min-h-36`} />
      </label>
      <div className="flex flex-wrap gap-3.5">
        {select("sector", t.sector, SECTORS.map((s) => [s, labels.sector[s]]))}
        {select("governorate", t.governorate, GOVERNORATES.map((g) => [g, labels.governorate[g]]))}
        <label className={fieldWide}>
          {t.city}
          <input name="city" maxLength={80} className={input} />
        </label>
        {select("stage", t.stage, STAGES.map((s) => [s, labels.stage[s]]))}
        <label className={fieldWide}>
          {t.capital}
          <input type="number" name="capitalRequired" required min={500} step={1} dir="ltr" className={input} />
        </label>
        {select("partnerType", t.partnerType, PARTNER_TYPES.map((p) => [p, labels.partner[p]]))}
        {select("dealForm", t.dealForm, DEAL_FORMS.map((d) => [d, labels.deal[d]]))}
        <label className={fieldWide}>
          {t.founded}
          <input type="number" name="foundedYear" min={1950} max={2030} dir="ltr" className={input} />
        </label>
        <label className={fieldWide}>
          {t.employees}
          <input type="number" name="employees" min={0} dir="ltr" className={input} />
        </label>
        {select("premises", t.premises, Object.entries(premises), false)}
      </div>
      <label className="flex min-h-11 items-center gap-2.5 text-[15px]">
        <input type="checkbox" name="licensed" className="size-5 accent-navy" />
        {t.licensed}
      </label>
      <label className={field}>
        {t.offer}
        <textarea name="offerText" required maxLength={2000} className={textarea} />
      </label>
      <label className={field}>
        {t.exit}
        <textarea name="exitPlan" maxLength={2000} className={textarea} />
      </label>
      <label className={field}>
        {t.risks}
        <textarea name="risksText" required maxLength={3000} className={textarea} />
      </label>
      <label className={field}>
        {t.debts}
        <textarea name="debtsDisclosure" maxLength={3000} className={textarea} />
      </label>

      <fieldset className="m-0 flex flex-col gap-3 rounded-2xl border border-line-2 p-4">
        <legend className="px-1 text-lg font-semibold">{t.milestonesTitle}</legend>
        <p className="m-0 text-sm text-slate">{t.milestonesHint}</p>
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex flex-wrap gap-3">
            <label className={fieldWide}>
              {t.milestoneTitle} {i + 1}
              <input name={`m_title_${i}`} maxLength={120} className={input} />
            </label>
            <label className={fieldWide}>
              {t.milestoneAmount}
              <input type="number" name={`m_amount_${i}`} min={1} dir="ltr" className={input} />
            </label>
            <label className={fieldWide}>
              {t.milestoneCondition}
              <input name={`m_condition_${i}`} maxLength={200} className={input} />
            </label>
          </div>
        ))}
      </fieldset>

      {message && (
        <p role="alert" className="m-0 rounded-xl bg-danger-tint p-3 text-sm text-danger">
          {message}
        </p>
      )}
      <SubmitButton pending={pending} className="min-h-12 self-start bg-navy px-8 font-bold text-white">{t.submit}</SubmitButton>
    </form>
  );
}
