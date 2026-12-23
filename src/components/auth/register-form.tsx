"use client";

import { useRef, useState } from "react";
import { registerAction } from "@/lib/actions/auth";
import { requiredConsents } from "@/lib/consents";
import { GOVERNORATES, PARTNER_TYPES, SECTORS, SIGNUP_ROLES, STAGES } from "@/lib/constants";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { useFormAction } from "../use-form-action";
import { SubmitButton } from "../submit-button";
import { chip, field, fieldWide, input, textarea } from "./styles";
import { PasswordField } from "./password-field";

type SignupRole = (typeof SIGNUP_ROLES)[number];
type Props = { lang: string; t: Dictionary["auth"]; labels: Dictionary["labels"]; legal: { accept: string; terms: string; privacy: string }; initialRole: SignupRole | null };

export function RegisterForm({ lang, t, labels, legal, initialRole }: Props) {
  const { state, onSubmit, pending } = useFormAction(registerAction.bind(null, lang));
  const [step, setStep] = useState(0);
  const [role, setRole] = useState<SignupRole>(initialRole ?? "INVESTOR");
  const stepRefs = useRef<(HTMLFieldSetElement | null)[]>([]);
  const steps = [t.stepBasics, t.stepRole, t.stepProfile, t.stepConsents];

  // Validate the visible step with the browser's own checks before moving on.
  function next() {
    const el = stepRefs.current[step];
    const fields = el ? Array.from(el.querySelectorAll<HTMLInputElement>("input, select, textarea")) : [];
    for (const f of fields) {
      if (!f.checkValidity()) {
        f.reportValidity();
        return;
      }
    }
    setStep((s) => Math.min(s + 1, steps.length - 1));
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <ol className="m-0 flex list-none flex-wrap gap-2 p-0">
        {steps.map((label, i) => (
          <li
            key={label}
            aria-current={i === step ? "step" : undefined}
            className={`flex-[1_1_150px] rounded-[10px] px-3 py-2.5 text-sm font-semibold ${i === step ? "bg-navy text-white" : i < step ? "bg-[#DDE3F2] text-ink" : "bg-line-2 text-ink"}`}
          >
            {i + 1}. {label}
          </li>
        ))}
      </ol>

      <div className="flex flex-col gap-5 rounded-[22px] border border-line bg-white p-6">
        <fieldset ref={(el) => void (stepRefs.current[0] = el)} hidden={step !== 0} className="m-0 flex flex-wrap gap-3.5 border-0 p-0">
          <legend className="mb-4 text-xl font-semibold">{t.stepBasics}</legend>
          <label className={fieldWide}>
            {t.email}
            <input type="email" name="email" required autoComplete="email" dir="ltr" className={input} />
          </label>
          <label className={fieldWide}>
            {t.username}
            <input name="username" required minLength={3} maxLength={30} pattern="[\p{L}\p{N}_.\-]+" autoComplete="username" className={input} />
          </label>
          <label className={fieldWide}>
            {t.phone}
            <input type="tel" name="phone" required pattern="\+?[0-9 ()\-]{7,20}" placeholder="+963" autoComplete="tel" dir="ltr" className={input} />
          </label>
          <PasswordField label={t.password} wide show={t.showPassword} hide={t.hidePassword} name="password" required minLength={10} autoComplete="new-password" />
          <label className={fieldWide}>
            {t.country}
            <input name="country" required maxLength={60} autoComplete="country-name" className={input} />
          </label>
          <label className={fieldWide}>
            {t.city}
            <input name="city" required maxLength={60} autoComplete="address-level2" className={input} />
          </label>
        </fieldset>

        <fieldset ref={(el) => void (stepRefs.current[1] = el)} hidden={step !== 1} className="m-0 flex flex-wrap gap-3 border-0 p-0">
          <legend className="mb-4 text-xl font-semibold">{t.chooseRole}</legend>
          {SIGNUP_ROLES.map((r) => (
            <label
              key={r}
              className="flex min-h-16 flex-[1_1_220px] cursor-pointer flex-col gap-1 rounded-xl border-2 border-line p-3.5 has-[:checked]:border-navy has-[:checked]:bg-mist"
            >
              <span className="flex items-center gap-2 text-base font-bold">
                <input type="radio" name="role" value={r} checked={role === r} onChange={() => setRole(r)} className="size-4 accent-navy" />
                {labels.role[r]}
              </span>
              <span className="text-[13px] leading-relaxed text-slate-2">{labels.roleHint[r]}</span>
            </label>
          ))}
        </fieldset>

        <fieldset ref={(el) => void (stepRefs.current[2] = el)} hidden={step !== 2} className="m-0 flex flex-col gap-4 border-0 p-0">
          <ProfileFields role={role} t={t} labels={labels} />
        </fieldset>

        <fieldset ref={(el) => void (stepRefs.current[3] = el)} hidden={step !== 3} className="m-0 flex flex-col gap-3 border-0 p-0">
          <legend className="mb-3 text-xl font-semibold">{t.stepConsents}</legend>
          {requiredConsents(role).map((c) => (
            <label key={c} className="flex min-h-11 cursor-pointer items-start gap-2.5 text-[15px] leading-[1.7]">
              <input type="checkbox" name={`consent_${c}`} required className="mt-1 size-5 shrink-0 accent-navy" />
              <span>{t.consents[c]}</span>
            </label>
          ))}
          <p className="m-0 flex flex-wrap gap-x-3 text-sm text-slate-2">
            {legal.accept}
            <a href={`/${lang}/terms`} target="_blank" rel="noreferrer" className="text-navy underline">
              {legal.terms}
            </a>
            <a href={`/${lang}/privacy`} target="_blank" rel="noreferrer" className="text-navy underline">
              {legal.privacy}
            </a>
          </p>
          {(role === "ADVISOR" || role === "LAWYER") && <p className="m-0 rounded-xl bg-mist p-3 text-sm">{t.professional.pendingNote}</p>}
        </fieldset>

        {state?.error && (
          <p role="alert" className="m-0 rounded-xl bg-danger-tint p-3 text-sm text-danger">
            {t.errors[state.error as keyof typeof t.errors] ?? t.errors.generic}
          </p>
        )}

        <div className="flex flex-wrap justify-between gap-2.5 border-t border-line-2 pt-4">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
            className="min-h-[46px] cursor-pointer rounded-full border border-[#C5CCDC] bg-white px-6 font-semibold disabled:cursor-default disabled:opacity-40"
          >
            {t.back}
          </button>
          {step < steps.length - 1 ? (
            <button type="button" onClick={next} className="min-h-[46px] cursor-pointer rounded-full bg-navy px-7 font-bold text-white">
              {t.next}
            </button>
          ) : (
            <SubmitButton pending={pending} className="min-h-[46px] bg-navy px-7 font-bold text-white">{t.create}</SubmitButton>
          )}
        </div>
      </div>
    </form>
  );
}

function Options({ name, values, label }: { name: string; values: Record<string, string>; label: string }) {
  return (
    <label className={fieldWide}>
      {label}
      <select name={name} required className={input}>
        {Object.entries(values).map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}

function Chips({ name, items, label }: { name: string; items: [string, string][]; label: string }) {
  return (
    <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
      <legend className="mb-2 text-sm text-slate-2">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {items.map(([v, l]) => (
          <label key={v} className={chip}>
            <input type="checkbox" name={name} value={v} className="size-4 accent-navy" />
            {l}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function ProfileFields({ role, t, labels }: { role: SignupRole; t: Dictionary["auth"]; labels: Dictionary["labels"] }) {
  const govOptions = Object.fromEntries(GOVERNORATES.map((g) => [g, labels.governorate[g]]));
  const stageOptions = Object.fromEntries(STAGES.map((s) => [s, labels.stage[s]]));

  if (role === "INVESTOR") {
    const i = t.investor;
    return (
      <>
        <h2 className="m-0 text-xl font-semibold">{i.title}</h2>
        <div className="flex flex-wrap gap-3.5">
          <Options name="investorType" values={i.types} label={i.type} />
          <Options name="budget" values={i.budgets} label={i.budget} />
          <Options name="experience" values={i.experiences} label={i.experience} />
          <Options name="horizon" values={i.horizons} label={i.horizon} />
          <Options name="riskTolerance" values={i.risks} label={i.risk} />
          <Options name="fundsSource" values={i.fundsOptions} label={i.funds} />
        </div>
        <p className="m-0 text-[13px] text-slate">{i.anyHint}</p>
        <Chips name="sectors" label={i.sectors} items={SECTORS.map((s) => [s, labels.sector[s]])} />
        <Chips name="governorates" label={i.governorates} items={GOVERNORATES.map((g) => [g, labels.governorate[g]])} />
        <Chips name="stages" label={i.stages} items={STAGES.map((s) => [s, labels.stage[s]])} />
        <Chips name="partnerTypes" label={i.partnerTypes} items={PARTNER_TYPES.map((p) => [p, labels.partner[p]])} />
      </>
    );
  }

  if (role === "OWNER") {
    const o = t.owner;
    return (
      <>
        <h2 className="m-0 text-xl font-semibold">{o.title}</h2>
        <div className="flex flex-wrap gap-3.5">
          <Options name="stage" values={stageOptions} label={o.stage} />
          <Options name="legalForm" values={o.legalForms} label={o.legalForm} />
          <label className={fieldWide}>
            {o.field}
            <input name="field" required maxLength={120} className={input} />
          </label>
          <Options name="experienceYears" values={o.experiences} label={o.experience} />
          <Options name="governorate" values={govOptions} label={o.governorate} />
        </div>
        <label className="flex min-h-11 items-center gap-2.5 text-[15px]">
          <input type="checkbox" name="hasLicense" className="size-5 accent-navy" />
          {o.hasLicense}
        </label>
      </>
    );
  }

  if (role === "EFFORT") {
    const e = t.effort;
    return (
      <>
        <h2 className="m-0 text-xl font-semibold">{e.title}</h2>
        <label className={field}>
          {e.skills}
          <textarea name="skills" required maxLength={600} className={textarea} />
        </label>
        <div className="flex flex-wrap gap-3.5">
          <Options name="governorate" values={govOptions} label={t.owner.governorate} />
          <Options name="availability" values={e.availabilities} label={e.availability} />
        </div>
      </>
    );
  }

  const p = t.professional;
  const lawyer = role === "LAWYER";
  return (
    <>
      <h2 className="m-0 text-xl font-semibold">{lawyer ? p.lawyerTitle : p.advisorTitle}</h2>
      <div className="flex flex-wrap gap-3.5">
        <label className={fieldWide}>
          {p.specialty}
          <input name="specialty" required maxLength={160} className={input} />
        </label>
        <Options name="yearsExperience" values={p.yearsOptions} label={p.years} />
        <label className={fieldWide}>
          {p.qualification}
          <input name="qualification" maxLength={200} className={input} />
        </label>
        {lawyer ? (
          <>
            <label className={fieldWide}>
              {p.barAssociation}
              <input name="barAssociation" required maxLength={120} className={input} />
            </label>
            <label className={fieldWide}>
              {p.barNumber}
              <input name="barNumber" required maxLength={60} dir="ltr" className={input} />
            </label>
            <label className={fieldWide}>
              {p.barBranch}
              <input name="barBranch" maxLength={60} className={input} />
            </label>
          </>
        ) : (
          <>
            <label className={fieldWide}>
              {p.references}
              <input name="references" maxLength={400} className={input} />
            </label>
            <label className={fieldWide}>
              {p.profileUrl}
              <input type="url" name="profileUrl" maxLength={300} dir="ltr" className={input} />
            </label>
          </>
        )}
      </div>
      <Chips
        name="languages"
        label={p.languages}
        items={[
          ["ar", "العربية"],
          ["en", "English"],
          ["tr", "Türkçe"],
          ["de", "Deutsch"],
        ]}
      />
      {lawyer && (
        <label className="flex min-h-11 items-center gap-2.5 text-[15px]">
          <input type="checkbox" name="liabilityInsurance" className="size-5 accent-navy" />
          {p.insurance}
        </label>
      )}
    </>
  );
}
