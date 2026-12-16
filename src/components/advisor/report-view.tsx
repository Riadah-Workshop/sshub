"use client";

import { useState, useTransition, type ReactNode } from "react";
import {
  askTaskAction,
  requestLegalAction,
  shareReportAction,
  startPlanAction,
  updateLegalAction,
  updateTaskAction,
} from "@/lib/actions/advisor";
import { formatUsd } from "@/lib/constants";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { fmt } from "@/lib/i18n/format";
import type { ReportView as Report } from "@/lib/services/advisor";

type A = Dictionary["advisor"];
type Lawyer = { id: string; username: string; country: string; specialty: string; barAssociation: string | null };
type Candidate = { id: string; username: string; country: string };

const card = "flex flex-col gap-3 rounded-[20px] border border-line bg-white p-[22px]";
const TABS = ["overview", "valuation", "partnership", "feasibility", "market", "agreement", "plan", "advice"] as const;
type Tab = (typeof TABS)[number];

function List({ items, tone }: { items: string[]; tone?: "ok" | "warn" }) {
  if (!items.length) return null;
  const dot = tone === "ok" ? "bg-ok" : tone === "warn" ? "bg-warn" : "bg-navy";
  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0">
      {items.map((x, i) => (
        <li key={i} className="flex gap-2.5 leading-[1.8]">
          <span className={`mt-[11px] size-1.5 shrink-0 rounded-full ${dot}`} aria-hidden />
          <span>{x}</span>
        </li>
      ))}
    </ul>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={card}>
      <h3 className="m-0 text-lg font-bold">{title}</h3>
      {children}
    </section>
  );
}

function Stat({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-t border-line-2 py-2.5 first:border-t-0">
      <span className="text-slate">{label}</span>
      <span className={strong ? "text-lg font-bold text-navy" : "font-semibold"}>{value}</span>
    </div>
  );
}

const dateFmt = (lang: string, d: Date | string) => new Date(d).toLocaleDateString(lang === "ar" ? "ar-SY" : lang, { year: "numeric", month: "long", day: "numeric" });
const addWeeks = (d: Date | string, w: number) => new Date(new Date(d).getTime() + w * 7 * 86400_000);

export function ReportView({
  report,
  a,
  lang,
  errors,
  lawyers = [],
  candidates = [],
}: {
  report: Report;
  a: A;
  lang: string;
  errors: Record<string, string>;
  lawyers?: Lawyer[];
  candidates?: Candidate[];
}) {
  const [tab, setTab] = useState<Tab>("overview");
  const c = report.content!;
  const f = report.figures;
  const owner = report.viewer === "owner" || report.viewer === "admin";

  return (
    <div className="flex flex-col gap-4">
      {report.viewer === "investor" && <p className="m-0 rounded-2xl bg-mist p-4 text-navy">{a.viewer.investor}</p>}
      {report.viewer === "lawyer" && <p className="m-0 rounded-2xl bg-mist p-4 text-navy">{a.viewer.lawyer}</p>}

      <div role="tablist" aria-label={a.title} className="-mx-[5%] flex gap-2 overflow-x-auto px-[5%] pb-1">
        {TABS.map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold ${tab === t ? "border-navy bg-navy text-white" : "border-line bg-white text-slate-2"}`}
          >
            {a.tabs[t]}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <>
          <section className="flex flex-col gap-4 rounded-[20px] bg-navy p-6 text-white">
            <div className="flex items-center gap-4">
              <div className="flex size-[76px] shrink-0 flex-col items-center justify-center rounded-full border-4 border-lime">
                <span className="text-2xl font-bold text-lime">{c.health.score}</span>
              </div>
              <div>
                <p className="m-0 text-sm text-on-navy">{a.health}</p>
                <p className="m-0 text-xl font-bold">{c.health.label}</p>
              </div>
            </div>
            <p className="m-0 leading-[1.9] text-on-navy">{c.summary}</p>
            <div className="flex flex-wrap gap-3 text-sm">
              <span className="rounded-full bg-white/10 px-3 py-1.5">
                {a.recommended}: <strong className="text-lime">{a.forms[c.partnership.recommendedForm]}</strong>
              </span>
              <span className="rounded-full bg-white/10 px-3 py-1.5">
                {a.partnerShare}: <strong className="text-lime">{c.partnership.partnerShareLow}%–{c.partnership.partnerShareHigh}%</strong>
              </span>
              <span className="rounded-full bg-white/10 px-3 py-1.5">
                {a.verdict}: <strong className="text-lime">{a.verdicts[c.feasibility.verdict]}</strong>
              </span>
            </div>
          </section>
          <div className="grid gap-4 md:grid-cols-2">
            <Section title={a.strengths}>
              <List items={c.health.strengths} tone="ok" />
            </Section>
            <Section title={a.weaknesses}>
              <List items={c.health.weaknesses} tone="warn" />
            </Section>
          </div>
        </>
      )}

      {tab === "valuation" && (
        <>
          <Section title={a.indicativeValue}>
            {f.valuation.method === "idea" || f.valuation.method === "missing" ? (
              <p className="m-0 text-slate">{a.methods[f.valuation.method]}</p>
            ) : (
              <>
                <p className="m-0 text-[28px] font-bold text-navy">
                  {formatUsd(f.valuation.low)} – {formatUsd(f.valuation.high)}
                </p>
                <p className="m-0 text-sm text-slate">{a.methods[f.valuation.method]}</p>
              </>
            )}
            {f.negativeEquity && <p className="m-0 rounded-xl bg-danger-tint p-3 text-danger">{a.negativeEquity}</p>}
            <p className="m-0 leading-[1.9]">{c.valuation.narrative}</p>
          </Section>
          <div className="grid gap-4 md:grid-cols-2">
            <Section title={a.netAssets}>
              <div>
                <Stat label={a.land} value={formatUsd(f.netAssets.land)} />
                <Stat label={a.machinery} value={formatUsd(f.netAssets.machinery)} />
                <Stat label={a.inventory} value={formatUsd(f.netAssets.inventory)} />
                <Stat label={a.receivables} value={formatUsd(f.netAssets.receivables)} />
                <Stat label={a.cash} value={formatUsd(f.netAssets.cash)} />
                <Stat label={a.debts} value={formatUsd(-f.netAssets.debts)} />
                <Stat label={a.netAssets} value={formatUsd(f.netAssets.value)} strong />
              </div>
            </Section>
            <Section title={a.adjustments}>
              {f.earnings && (
                <Stat label={fmt(a.earningsMethod, { low: f.earnings.multipleLow, high: f.earnings.multipleHigh })} value={`${formatUsd(f.earnings.low)} – ${formatUsd(f.earnings.high)}`} />
              )}
              <List items={c.valuation.adjustments} />
              {c.valuation.recommendIndependentValuer && <p className="m-0 rounded-xl bg-warn-tint p-3 text-warn">{a.independentValuer}</p>}
            </Section>
          </div>
        </>
      )}

      {tab === "partnership" && (
        <>
          <Section title={a.recommended}>
            <p className="m-0 text-2xl font-bold text-navy">{a.forms[c.partnership.recommendedForm]}</p>
            <p className="m-0 leading-[1.9]">{c.partnership.why}</p>
            <div>
              <Stat label={a.partnerShare} value={`${c.partnership.partnerShareLow}% – ${c.partnership.partnerShareHigh}%`} strong />
              {f.partnerShare && <Stat label={a.computedShare.split(":")[0]} value={`${f.partnerShare.low}% – ${f.partnerShare.high}%`} />}
              <Stat label={a.profitSplit} value={c.partnership.profitSplit} />
              <Stat label={a.partnerRole} value={c.partnership.partnerRole} />
            </div>
          </Section>
          <div className="grid gap-4 md:grid-cols-2">
            <Section title={a.governance}>
              <List items={c.partnership.governance} />
            </Section>
            <Section title={a.exitOptions}>
              <List items={c.partnership.exitOptions} />
            </Section>
          </div>
          {c.partnership.alternatives.length > 0 && (
            <Section title={a.alternatives}>
              <div className="flex flex-col gap-3">
                {c.partnership.alternatives.map((x, i) => (
                  <div key={i} className="rounded-2xl bg-paper p-4">
                    <p className="m-0 font-bold">{x.form}</p>
                    <p className="m-0 text-sm text-slate">
                      {a.when}: {x.when}
                    </p>
                    <p className="m-0 mt-2 text-sm text-ok">+ {x.pros}</p>
                    <p className="m-0 text-sm text-warn">− {x.cons}</p>
                  </div>
                ))}
              </div>
            </Section>
          )}
        </>
      )}

      {tab === "feasibility" && (
        <>
          <Section title={a.verdict}>
            <p className="m-0 text-2xl font-bold text-navy">{a.verdicts[c.feasibility.verdict]}</p>
            <p className="m-0 leading-[1.9]">{c.feasibility.verdictReason}</p>
            <div>
              <Stat label={a.breakEven} value={fmt(a.months, { n: c.feasibility.breakEvenMonths })} />
              <Stat label={a.payback} value={fmt(a.years, { n: c.feasibility.paybackYears })} />
            </div>
          </Section>
          <Section title={a.scenarios}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[460px] border-collapse text-start text-sm">
                <thead>
                  <tr className="text-slate">
                    <th className="py-2 text-start font-medium" />
                    <th className="py-2 text-start font-medium">{a.revenue}</th>
                    <th className="py-2 text-start font-medium">{a.costs}</th>
                    <th className="py-2 text-start font-medium">{a.profit}</th>
                  </tr>
                </thead>
                <tbody>
                  {c.feasibility.scenarios.map((s, i) => (
                    <tr key={i} className="border-t border-line-2 align-top">
                      <td className="py-2.5">
                        <strong>{s.name}</strong>
                        <br />
                        <span className="text-slate">{s.note}</span>
                      </td>
                      <td className="py-2.5">{formatUsd(s.monthlyRevenue)}</td>
                      <td className="py-2.5">{formatUsd(s.monthlyCosts)}</td>
                      <td className={`py-2.5 font-semibold ${s.monthlyRevenue - s.monthlyCosts >= 0 ? "text-ok" : "text-danger"}`}>
                        {formatUsd(s.monthlyRevenue - s.monthlyCosts)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
          <div className="grid gap-4 md:grid-cols-2">
            <Section title={a.useOfFunds}>
              <div>
                {c.feasibility.useOfFunds.map((u, i) => (
                  <Stat key={i} label={u.item} value={formatUsd(u.amount)} />
                ))}
              </div>
            </Section>
            <Section title={a.assumptions}>
              <List items={c.feasibility.assumptions} />
            </Section>
          </div>
          <Section title={a.risks}>
            <div className="flex flex-col gap-3">
              {c.feasibility.risks.map((r, i) => (
                <div key={i} className="rounded-2xl bg-warn-tint p-4">
                  <p className="m-0 font-semibold text-warn">{r.risk}</p>
                  <p className="m-0 mt-1 text-sm">
                    {a.mitigation}: {r.mitigation}
                  </p>
                </div>
              ))}
            </div>
          </Section>
        </>
      )}

      {tab === "market" && (
        <>
          <Section title={a.marketNotes}>
            <p className="m-0 leading-[1.9]">{c.market.notes}</p>
          </Section>
          <Section title={a.competitors}>
            <div className="flex flex-col gap-3">
              {c.market.competitors.map((x, i) => (
                <div key={i} className="rounded-2xl bg-paper p-4">
                  <p className="m-0 font-bold">
                    {x.name} <span className="text-sm font-normal text-slate">· {x.kind}</span>
                  </p>
                  <p className="m-0 mt-1 text-sm">{x.notes}</p>
                  <p className="m-0 mt-1 text-sm text-ok">
                    {a.differentiate}: {x.differentiate}
                  </p>
                </div>
              ))}
            </div>
          </Section>
        </>
      )}

      {tab === "agreement" && <Agreement report={report} a={a} lang={lang} errors={errors} lawyers={lawyers} owner={owner} />}
      {tab === "plan" && <Plan report={report} a={a} lang={lang} errors={errors} owner={owner} />}

      {tab === "advice" && (
        <div className="grid gap-4 md:grid-cols-3">
          <Section title={a.dos}>
            <List items={c.dos} tone="ok" />
          </Section>
          <Section title={a.donts}>
            <List items={c.donts} tone="warn" />
          </Section>
          <Section title={a.tips}>
            <List items={c.tips} />
          </Section>
        </div>
      )}

      {owner && <SharePanel report={report} a={a} errors={errors} candidates={candidates} />}
      <p className="m-0 text-sm text-slate">{a.disclaimer}</p>
    </div>
  );
}

// ---------- Agreement and lawyer review ----------

function agreementText(report: Report) {
  const g = report.content!.agreement;
  return [g.title, "", ...g.clauses.flatMap((c, i) => [`${i + 1}. ${c.heading}`, c.body, ""])].join("\n");
}

function Agreement({ report, a, lang, errors, lawyers, owner }: { report: Report; a: A; lang: string; errors: Record<string, string>; lawyers: Lawyer[]; owner: boolean }) {
  const g = report.content!.agreement;
  const [copied, setCopied] = useState(false);
  return (
    <>
      <p className="m-0 rounded-2xl bg-warn-tint p-4 font-semibold text-warn">{a.agreementNote}</p>
      <section className={card}>
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="m-0 text-lg font-bold">{g.title}</h3>
          <button
            type="button"
            className="ms-auto rounded-full border border-line px-4 py-2 text-sm font-semibold text-navy"
            onClick={async () => {
              await navigator.clipboard.writeText(agreementText(report));
              setCopied(true);
            }}
          >
            {copied ? a.copied : a.copy}
          </button>
        </div>
        <ol className="m-0 flex flex-col gap-4 ps-5">
          {g.clauses.map((c, i) => (
            <li key={i} className="leading-[1.9]">
              <strong>{c.heading}</strong>
              <p className="m-0 whitespace-pre-line">{c.body}</p>
            </li>
          ))}
        </ol>
      </section>
      <Section title={a.lawyerChecklist}>
        <List items={g.lawyerChecklist} />
      </Section>
      {owner && <LegalRequest report={report} a={a} errors={errors} lawyers={lawyers} lang={lang} />}
      {report.viewer === "lawyer" && <LawyerReply report={report} a={a} errors={errors} />}
    </>
  );
}

function LegalRequest({ report, a, errors, lawyers, lang }: { report: Report; a: A; errors: Record<string, string>; lawyers: Lawyer[]; lang: string }) {
  const [lawyerId, setLawyerId] = useState(lawyers[0]?.id ?? "");
  const [message, setMessage] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <Section title={a.legal.title}>
      {report.reviews.map((v) => (
        <div key={v.id} className="rounded-2xl bg-paper p-4">
          <p className="m-0 font-semibold">
            {v.lawyer} · <span className="text-slate">{a.legal.status[v.status]}</span> · <span className="text-sm text-slate">{dateFmt(lang, v.updatedAt)}</span>
          </p>
          {v.notes && (
            <div className="mt-2">
              <p className="m-0 text-sm text-slate">{a.legal.notes}</p>
              <p className="m-0 whitespace-pre-line leading-[1.9]">{v.notes}</p>
            </div>
          )}
        </div>
      ))}
      <p className="m-0 text-slate">{a.legal.hint}</p>
      {lawyers.length === 0 ? (
        <p className="m-0 text-slate">{a.legal.none}</p>
      ) : (
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await requestLegalAction(report.id, lawyerId, message);
              setMsg(r.ok ? a.legal.requested : (errors[r.error] ?? errors.generic));
              if (r.ok) setMessage("");
            });
          }}
        >
          <label className="flex flex-col gap-1.5">
            <span className="font-medium text-slate-2">{a.legal.choose}</span>
            <select className="rounded-xl border border-line bg-white px-3 py-3" value={lawyerId} onChange={(e) => setLawyerId(e.target.value)}>
              {lawyers.map((l) => (
                <option key={l.id} value={l.id}>
                  {[l.username, l.specialty, l.barAssociation, l.country].filter(Boolean).join(" · ")}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-medium text-slate-2">{a.legal.message}</span>
            <textarea className="rounded-xl border border-line px-3.5 py-3" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={2000} />
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <button disabled={pending} className="rounded-xl bg-navy px-5 py-3 font-semibold text-white disabled:opacity-60">
              {a.legal.request}
            </button>
            {msg && (
              <p role="status" className="m-0 text-slate">
                {msg}
              </p>
            )}
          </div>
        </form>
      )}
    </Section>
  );
}

function LawyerReply({ report, a, errors }: { report: Report; a: A; errors: Record<string, string> }) {
  const review = report.reviews[0];
  const [notes, setNotes] = useState(review?.notes ?? "");
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (!review) return null;
  const send = (status: string) =>
    start(async () => {
      const r = await updateLegalAction(review.id, status, notes);
      setMsg(r.ok ? (status === "IN_REVIEW" ? a.legal.status.IN_REVIEW : a.lawyer.sent) : (errors[r.error] ?? errors.generic));
    });
  return (
    <Section title={a.lawyer.notes}>
      <p className="m-0 text-sm text-slate">{a.legal.status[review.status]}</p>
      {review.message && <p className="m-0 rounded-xl bg-paper p-3">{review.message}</p>}
      <textarea className="rounded-xl border border-line px-3.5 py-3" rows={8} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={8000} aria-label={a.lawyer.notes} />
      <div className="flex flex-wrap gap-3">
        {review.status === "REQUESTED" && (
          <button type="button" disabled={pending} onClick={() => send("IN_REVIEW")} className="rounded-xl border border-line px-5 py-3 font-semibold text-navy">
            {a.lawyer.start}
          </button>
        )}
        <button type="button" disabled={pending} onClick={() => send("DONE")} className="rounded-xl bg-navy px-5 py-3 font-semibold text-white disabled:opacity-60">
          {a.lawyer.done}
        </button>
        <button type="button" disabled={pending} onClick={() => send("DECLINED")} className="rounded-xl bg-danger-tint px-5 py-3 font-semibold text-danger">
          {a.lawyer.decline}
        </button>
      </div>
      {msg && (
        <p role="status" className="m-0 text-slate">
          {msg}
        </p>
      )}
    </Section>
  );
}

// ---------- Follow-up plan ----------

function Plan({ report, a, lang, errors, owner }: { report: Report; a: A; lang: string; errors: Record<string, string>; owner: boolean }) {
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [pending, start] = useTransition();
  const phases = report.content!.plan;
  const done = report.tasks.filter((t) => t.status === "DONE" || t.status === "SKIPPED").length;
  const total = report.tasks.length;

  return (
    <>
      <section className={card}>
        <p className="m-0 text-slate">{a.plan.intro}</p>
        {report.planStart ? (
          <>
            <p className="m-0 font-semibold">{fmt(a.plan.startedOn, { date: dateFmt(lang, report.planStart) })}</p>
            <div className="flex items-center gap-3">
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-mist" role="progressbar" aria-valuenow={done} aria-valuemin={0} aria-valuemax={total}>
                <div className="h-full rounded-full bg-lime" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
              </div>
              <span className="text-sm text-slate">{fmt(a.plan.progress, { done, total })}</span>
            </div>
          </>
        ) : (
          owner && (
            <form
              className="flex flex-wrap items-end gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                start(async () => void (await startPlanAction(report.id, startDate)));
              }}
            >
              <label className="flex flex-col gap-1.5">
                <span className="font-medium text-slate-2">{a.plan.startDate}</span>
                <input type="date" className="rounded-xl border border-line px-3 py-2.5" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              </label>
              <button disabled={pending} className="rounded-xl bg-navy px-5 py-3 font-semibold text-white disabled:opacity-60">
                {a.plan.start}
              </button>
            </form>
          )
        )}
      </section>

      {phases.map((ph, pi) => {
        const tasks = report.tasks.filter((t) => t.phase === pi + 1);
        return (
          <section key={pi} className={card}>
            <div className="flex flex-wrap items-baseline gap-x-3">
              <span className="flex size-8 items-center justify-center rounded-full bg-lime font-bold text-navy-deep">{pi + 1}</span>
              <h3 className="m-0 text-lg font-bold">{ph.name}</h3>
              <span className="text-sm text-slate">{fmt(a.plan.weeks, { from: ph.startWeek + 1, to: ph.startWeek + ph.weeks })}</span>
            </div>
            <p className="m-0 text-slate">{ph.goal}</p>
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {tasks.map((t) => (
                <TaskItem key={t.id} task={t} a={a} lang={lang} errors={errors} owner={owner} planStart={report.planStart} />
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}

function TaskItem({ task, a, lang, errors, owner, planStart }: { task: Report["tasks"][number]; a: A; lang: string; errors: Record<string, string>; owner: boolean; planStart: Date | null }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState(task.note ?? "");
  const [question, setQuestion] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  // Read the clock once per mount (render must stay pure).
  const [now] = useState(() => Date.now());
  const due = planStart ? addWeeks(planStart, task.startWeek + task.weeks) : null;
  const overdue = due && task.status !== "DONE" && task.status !== "SKIPPED" && due.getTime() < now;
  const doneLike = task.status === "DONE" || task.status === "SKIPPED";

  return (
    <li className={`rounded-2xl border p-4 ${doneLike ? "border-ok-tint bg-ok-tint/40" : "border-line-2"}`}>
      <div className="flex flex-wrap items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className={`m-0 font-semibold ${task.status === "DONE" ? "text-ok" : ""}`}>{task.title}</p>
          <p className="m-0 text-sm leading-[1.8] text-slate">{task.detail}</p>
          {due && (
            <p className={`m-0 text-sm ${overdue ? "font-semibold text-danger" : "text-slate"}`}>
              {fmt(a.plan.due, { date: dateFmt(lang, due) })}
              {overdue ? ` · ${a.plan.overdue}` : ""}
            </p>
          )}
        </div>
        {owner ? (
          <select
            aria-label={task.title}
            className="rounded-xl border border-line bg-white px-3 py-2 text-sm"
            value={task.status}
            disabled={pending}
            onChange={(e) => start(async () => void (await updateTaskAction(task.id, { status: e.target.value })))}
          >
            {(["TODO", "DOING", "DONE", "SKIPPED"] as const).map((s) => (
              <option key={s} value={s}>
                {a.plan.status[s]}
              </option>
            ))}
          </select>
        ) : (
          <span className="rounded-full bg-mist px-3 py-1 text-sm text-navy">{a.plan.status[task.status]}</span>
        )}
      </div>

      {owner && (
        <>
          <button type="button" className="mt-2 text-sm font-semibold text-navy underline" aria-expanded={open} onClick={() => setOpen(!open)}>
            {a.plan.ask}
          </button>
          {open && (
            <div className="mt-3 flex flex-col gap-3">
              {task.messages.map((m) => (
                <div key={m.id} className="flex flex-col gap-2">
                  <p className="m-0 self-start rounded-2xl bg-mist px-3.5 py-2">{m.question}</p>
                  {m.answer && <p className="m-0 whitespace-pre-line rounded-2xl bg-lime-tint px-3.5 py-3 leading-[1.9]">{m.answer}</p>}
                </div>
              ))}
              <form
                className="flex flex-col gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  setErr(null);
                  start(async () => {
                    const r = await askTaskAction(task.id, question);
                    if (r.ok) setQuestion("");
                    else setErr(errors[r.error] ?? errors.generic);
                  });
                }}
              >
                <textarea className="rounded-xl border border-line px-3.5 py-3" rows={2} placeholder={a.plan.askPlaceholder} value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={1000} />
                <div className="flex items-center gap-3">
                  <button disabled={pending || question.trim().length < 3} className="rounded-xl bg-navy px-5 py-2.5 font-semibold text-white disabled:opacity-60">
                    {a.plan.askButton}
                  </button>
                  {pending && <span className="text-sm text-slate">{a.plan.asking}</span>}
                  {err && <span className="text-sm text-danger">{err}</span>}
                </div>
              </form>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-slate-2">{a.plan.note}</span>
                <textarea className="rounded-xl border border-line px-3.5 py-3" rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} />
              </label>
              <button type="button" disabled={pending} className="self-start rounded-xl border border-line px-4 py-2 text-sm font-semibold text-navy" onClick={() => start(async () => void (await updateTaskAction(task.id, { note })))}>
                {a.plan.saveNote}
              </button>
            </div>
          )}
        </>
      )}
    </li>
  );
}

// ---------- Sharing ----------

function SharePanel({ report, a, errors, candidates }: { report: Report; a: A; errors: Record<string, string>; candidates: Candidate[] }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const shared = new Set(report.shares.map((x) => x.userId));
  return (
    <Section title={a.share.title}>
      <p className="m-0 text-slate">{a.share.hint}</p>
      {candidates.length === 0 && <p className="m-0 text-slate">{a.share.none}</p>}
      <ul className="m-0 flex list-none flex-col p-0">
        {candidates.map((c) => {
          const on = shared.has(c.id);
          return (
            <li key={c.id} className="flex items-center gap-3 border-t border-line-2 py-2.5 first:border-t-0">
              <span className="font-semibold">@{c.username}</span>
              <span className="text-sm text-slate">{c.country}</span>
              {on && <span className="rounded-full bg-ok-tint px-2.5 py-0.5 text-xs text-ok">{a.share.shared}</span>}
              <button
                type="button"
                disabled={pending}
                className={`ms-auto rounded-full px-4 py-2 text-sm font-semibold ${on ? "border border-line text-slate-2" : "bg-navy text-white"}`}
                onClick={() =>
                  start(async () => {
                    const r = await shareReportAction(report.id, c.id, !on);
                    setErr(r.ok ? null : (errors[r.error] ?? errors.generic));
                  })
                }
              >
                {on ? a.share.unshare : a.share.share}
              </button>
            </li>
          );
        })}
      </ul>
      {err && <p className="m-0 text-danger">{err}</p>}
    </Section>
  );
}
