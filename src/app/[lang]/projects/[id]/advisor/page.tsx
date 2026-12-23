import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { IntakeForm } from "@/components/advisor/intake-form";
import { GenerateButton, ReportPoller } from "@/components/advisor/report-actions";
import { ReportView } from "@/components/advisor/report-view";
import { requireUser } from "@/lib/auth/dal";
import { formatUsd } from "@/lib/constants";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isLocale } from "@/lib/i18n/config";
import { fmt } from "@/lib/i18n/format";
import { getAdvisor } from "@/lib/services/advisor";

export default function AdvisorPage({ params }: PageProps<"/[lang]/projects/[id]/advisor">) {
  return (
    <Suspense fallback={<div className="mx-[5%] my-10 h-[60vh] animate-pulse rounded-3xl bg-white" aria-hidden />}>
      <Advisor params={params} />
    </Suspense>
  );
}

const card = "flex flex-col gap-3 rounded-[20px] border border-line bg-white p-[22px]";

async function Advisor({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const { lang, id } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang);
  const data = await getAdvisor(user, id);
  if (!data.ok) notFound();
  const dict = await getDictionary(lang);
  const a = dict.advisor;
  const errors = dict.auth.errors as Record<string, string>;
  const latest = data.latest;
  const step = latest?.status === "READY" ? (latest.planStart ? 3 : 2) : 1;

  return (
    <main className="flex flex-col gap-5 px-[5%] pt-7 pb-14">
      <Link href={`/${lang}/projects/${id}`} className="self-start py-2 font-semibold text-navy">
        {data.project.title}
      </Link>
      <header className="flex flex-col gap-3">
        <h1 className="m-0 text-[clamp(28px,3.6vw,40px)] font-bold">{a.title}</h1>
        <p className="m-0 max-w-[780px] text-[17px] leading-[1.9] text-slate-2">{a.intro}</p>
        <ol className="m-0 flex list-none flex-wrap gap-2 p-0 text-sm" aria-label={a.title}>
          {[a.stepQuestions, a.stepReport, a.stepPlan].map((s, i) => (
            <li key={s} aria-current={step === i + 1 ? "step" : undefined} className={`flex items-center gap-2 rounded-full px-3.5 py-1.5 ${step > i ? "bg-navy text-white" : "bg-mist text-slate-2"}`}>
              <span className={`flex size-5 items-center justify-center rounded-full text-xs font-bold ${step > i ? "bg-lime text-navy-deep" : "bg-white"}`}>{i + 1}</span>
              {s}
            </li>
          ))}
        </ol>
      </header>

      {!data.configured && <p className="m-0 rounded-2xl bg-warn-tint p-4 text-warn">{a.off}</p>}

      <details className={card} open={!latest}>
        <summary className="cursor-pointer text-xl font-bold">{a.stepQuestions}</summary>
        <div className="pt-4">
          <IntakeForm projectId={id} initial={data.intake} f={a.form} errors={errors} />
        </div>
      </details>

      {data.preview?.valuation.method === "missing" && <p className="m-0 rounded-2xl bg-mist p-4 text-navy">{a.methods.missing}</p>}
      {data.preview && data.preview.valuation.method !== "idea" && data.preview.valuation.method !== "missing" && (
        <section className={card}>
          <h2 className="m-0 text-lg font-bold">{a.preview.title}</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <p className="m-0 text-sm text-slate">{a.preview.value}</p>
              <p className="m-0 text-xl font-bold text-navy">
                {formatUsd(data.preview.valuation.low)} – {formatUsd(data.preview.valuation.high)}
              </p>
            </div>
            {data.preview.partnerShare && (
              <div>
                <p className="m-0 text-sm text-slate">{fmt(a.preview.share, { capital: formatUsd(data.preview.capital) })}</p>
                <p className="m-0 text-xl font-bold text-navy">
                  {data.preview.partnerShare.low}% – {data.preview.partnerShare.high}%
                </p>
              </div>
            )}
            <div>
              <p className="m-0 text-sm text-slate">{a.preview.monthlyProfit}</p>
              <p className={`m-0 text-xl font-bold ${data.preview.monthlyProfit >= 0 ? "text-ok" : "text-danger"}`}>{formatUsd(data.preview.monthlyProfit)}</p>
            </div>
          </div>
          <p className="m-0 text-sm text-slate">{a.preview.note}</p>
        </section>
      )}

      {data.configured && latest?.status !== "GENERATING" && (
        <GenerateButton projectId={id} lang={lang} label={latest ? a.regenerate : a.generate} disabled={!data.complete} errors={errors} consent={data.aiConsent ? undefined : { label: a.aiConsent, notice: a.aiNotice, privacy: dict.footer.privacy }} />
      )}
      {!data.complete && <p className="m-0 text-sm text-slate">{errors.advisorIncomplete}</p>}

      {latest?.status === "GENERATING" && (
        <div role="status" className="flex items-center gap-3 rounded-2xl bg-mist p-5 text-navy">
          <span className="size-5 shrink-0 animate-spin rounded-full border-[3px] border-navy border-t-transparent" aria-hidden />
          {a.generating}
          <ReportPoller />
        </div>
      )}
      {latest?.status === "FAILED" && (
        <div role="alert" className="flex flex-col gap-1 rounded-2xl bg-danger-tint p-4 text-danger">
          <p className="m-0">{a.failed}</p>
          {latest.error && <p className="m-0 text-sm opacity-80" dir="ltr">{fmt(a.failedDetail, { reason: latest.error })}</p>}
        </div>
      )}

      {latest?.status === "READY" && latest.content && (
        <>
          <h2 className="m-0 mt-2 text-2xl font-bold">
            {a.ready} <span className="text-base font-normal text-slate">· {fmt(a.createdOn, { date: new Date(latest.createdAt).toLocaleDateString(lang) })}</span>
          </h2>
          <ReportView report={{ ...latest, viewer: user.role === "ADMIN" && latest.ownerId !== user.id ? "admin" : "owner" }} a={a} lang={lang} errors={errors} lawyers={data.lawyers} candidates={data.candidates} />
        </>
      )}

      {data.reports.length > 1 && (
        <section className={card}>
          <h2 className="m-0 text-lg font-bold">{a.history}</h2>
          <ul className="m-0 flex list-none flex-col p-0">
            {data.reports.slice(1).map((r) => (
              <li key={r.id} className="flex items-center gap-3 border-t border-line-2 py-2.5 first:border-t-0">
                <span>{new Date(r.createdAt).toLocaleString(lang)}</span>
                <span className="text-sm text-slate">{r.status === "READY" ? a.ready : r.status === "FAILED" ? a.failed : a.generating.split(".")[0]}</span>
                {r.status === "READY" && (
                  <Link className="ms-auto font-semibold text-navy underline" href={`/${lang}/advisor/reports/${r.id}`}>
                    {a.view}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
