import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { InterestBar } from "@/components/interest-bar";
import { StageTag } from "@/components/stage-tag";
import { SubmitButton } from "@/components/submit-button";
import {
  answerQuestionAction,
  askQuestionAction,
  registerInterestAction,
  requestIntroAction,
  toggleSaveAction,
} from "@/lib/actions/projects";
import { getCurrentUser } from "@/lib/auth/dal";
import { formatUsd } from "@/lib/constants";
import { getProject } from "@/lib/data/projects";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { fmt } from "@/lib/i18n/format";

export default function ProjectPage({ params }: PageProps<"/[lang]/projects/[id]">) {
  return (
    <Suspense fallback={<div className="mx-[5%] my-10 h-[60vh] animate-pulse rounded-3xl bg-white" aria-hidden />}>
      <ProjectContent params={params} />
    </Suspense>
  );
}

const card = "flex flex-col gap-3 rounded-[20px] border border-line bg-white p-[22px]";

async function ProjectContent({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const { lang, id } = await params;
  if (!isLocale(lang)) notFound();
  const [dict, user] = await Promise.all([getDictionary(lang), getCurrentUser()]);
  const data = await getProject(id, user);
  if (!data) notFound();
  const { project: p } = data;
  const t = dict.project;
  const L = dict.labels;
  const gov = L.governorate[p.governorate as keyof typeof L.governorate] ?? p.governorate;
  const sector = L.sector[p.sector as keyof typeof L.sector] ?? p.sector;
  const isInvestor = user?.role === "INVESTOR";

  return (
    <main className="flex flex-col gap-5 px-[5%] pt-7 pb-14">
      <Link href={`/${lang}#projects`} className="self-start py-2 font-semibold text-navy">
        {t.back}
      </Link>

      {!data.visible && (
        <p className="m-0 rounded-2xl bg-warn-tint p-4 text-warn">
          {t.notPublished} ({L.status[p.status]})
          {p.reviewNote && (
            <>
              <br />
              <strong>{t.reviewNote}:</strong> {p.reviewNote}
            </>
          )}
        </p>
      )}

      {data.isOwner && (
        <Link href={`/${lang}/projects/${p.id}/advisor`} className="flex flex-wrap items-center gap-3 rounded-2xl bg-navy p-4 text-white">
          <span className="rounded-full bg-lime px-3 py-1 text-sm font-bold text-navy-deep">{dict.advisor.open}</span>
          <span className="text-on-navy">{dict.advisor.openHint}</span>
        </Link>
      )}

      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2 text-[13px]">
          <StageTag stage={p.stage} label={L.stage[p.stage]} />
          {p.badges.map((b) => (
            <span key={b} className="rounded-xl bg-mist px-3 py-1 text-navy">
              {L.badge[b]}
            </span>
          ))}
          <span className="text-slate">{[sector, gov, p.city].filter(Boolean).join(lang === "ar" ? "، " : ", ")}</span>
          {data.match !== null && (
            <span className="rounded-xl bg-lime-tint px-3 py-1 font-semibold text-[#2E4300]">{fmt(dict.projects.match, { score: data.match })}</span>
          )}
        </div>
        <h1 className="m-0 text-[clamp(28px,3.6vw,42px)] leading-snug font-bold">{p.title}</h1>
        <p className="m-0 max-w-[760px] text-[17px] leading-[1.9] font-light text-slate-2">{p.summary}</p>
      </header>

      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-[18px]">
          <section className={card}>
            <h2 className="m-0 text-[19px]">{t.current}</h2>
            <dl className="m-0 flex flex-wrap gap-3">
              {[
                [t.founded, p.foundedYear ?? "—"],
                [t.employees, p.employees ?? "—"],
                [t.licensed, p.licensed ? t.yes : t.no],
                [t.premises, p.premises ? t.premisesValue[p.premises as keyof typeof t.premisesValue] : "—"],
              ].map(([k, v]) => (
                <div key={String(k)} className="flex-[1_1_140px] rounded-[14px] bg-paper px-3.5 py-3">
                  <dt className="text-[13px] text-slate">{k}</dt>
                  <dd className="m-0 text-[17px] font-bold">{v}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className={card}>
            <h2 className="m-0 text-[19px]">{t.about}</h2>
            <p className="m-0 text-[15px] leading-[1.9] whitespace-pre-line">{p.description}</p>
          </section>

          {p.milestones.length > 0 && (
            <section className={card}>
              <h2 className="m-0 text-[19px]">{t.milestones}</h2>
              <p className="m-0 text-sm leading-[1.8] text-slate">{t.milestonesNote}</p>
              <ol className="m-0 flex list-none flex-wrap gap-3.5 p-0">
                {p.milestones.map((m, i) => (
                  <li
                    key={m.id}
                    className={`flex flex-[1_1_200px] flex-col gap-1 border-t-[3px] pt-3 ${i === 0 ? "border-navy" : i === 1 ? "border-[#8C99C4]" : "border-[#C5CCDC]"}`}
                  >
                    <span className="text-[13px] text-slate">{fmt(t.milestoneLabel, { n: m.order, condition: m.condition })}</span>
                    <span className="text-[17px] font-bold">{m.title}</span>
                    <span className="text-[15px]">{formatUsd(m.amount)}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section className={card}>
            <h2 className="m-0 text-[19px]">{t.offer}</h2>
            <p className="m-0 text-[15px] leading-[1.9] whitespace-pre-line">{p.offerText}</p>
            {p.exitPlan && (
              <>
                <h3 className="m-0 text-base">{t.exit}</h3>
                <p className="m-0 text-[15px] leading-[1.9] whitespace-pre-line">{p.exitPlan}</p>
              </>
            )}
          </section>

          <section className={card}>
            <h2 className="m-0 text-[19px]">{t.risks}</h2>
            <p className="m-0 text-[15px] leading-[1.9] whitespace-pre-line">{p.risksText}</p>
            {p.debtsDisclosure && (
              <>
                <h3 className="m-0 text-base">{t.debts}</h3>
                <p className="m-0 text-[15px] leading-[1.9] whitespace-pre-line">{p.debtsDisclosure}</p>
              </>
            )}
          </section>

          <section className={card} aria-labelledby="qa">
            <h2 id="qa" className="m-0 text-[19px]">
              {t.qaTitle}
            </h2>
            <p className="m-0 text-[13px] text-slate">{t.qaNote}</p>
            {p.questions.length === 0 && <p className="m-0 text-[15px] text-slate">{t.qaEmpty}</p>}
            {p.questions.map((q) => (
              <article key={q.id} className="flex flex-col gap-2 border-t border-line-2 pt-3.5">
                <div className="text-[13px] text-slate">{[q.asker.username, q.asker.country].join(lang === "ar" ? "، " : ", ")}</div>
                <div className="text-base leading-relaxed font-semibold">{q.body}</div>
                {q.answer ? (
                  <div className="rounded-[14px] bg-paper px-3.5 py-3 text-[15px] leading-[1.8]">
                    <span className="font-semibold">{t.ownerAnswer}: </span>
                    {q.answer}
                  </div>
                ) : data.isOwner ? (
                  <form action={answerQuestionAction.bind(null, q.id)} className="flex flex-col gap-2">
                    <label className="flex flex-col gap-1.5 text-sm text-slate-2">
                      {t.answerLabel}
                      <textarea name="answer" required maxLength={2000} className="min-h-20 rounded-[14px] border border-[#C5CCDC] p-3 text-[15px] text-ink" />
                    </label>
                    <SubmitButton className="self-start bg-navy text-white">{t.answerButton}</SubmitButton>
                  </form>
                ) : (
                  <div className="text-sm text-warn">{t.awaiting}</div>
                )}
              </article>
            ))}
            {user && !data.isOwner && data.visible && user.status === "ACTIVE" && (
              <form action={askQuestionAction.bind(null, p.id)} className="flex flex-col gap-2.5 border-t border-line-2 pt-3.5">
                <label className="flex flex-col gap-1.5 text-sm text-slate-2">
                  {t.askLabel}
                  <textarea name="body" required maxLength={1000} className="min-h-[90px] rounded-[14px] border border-[#C5CCDC] p-3 text-[15px] text-ink" />
                </label>
                <SubmitButton className="self-start bg-navy text-white">{t.askButton}</SubmitButton>
              </form>
            )}
          </section>
        </div>

        <aside className="flex flex-[1_1_320px] flex-col gap-4">
          <section className="flex flex-col gap-3.5 rounded-[22px] border border-line bg-white p-[22px]">
            <div className="flex items-start gap-2.5">
              <div className="flex-1">
                <div className="text-[13px] text-slate">{t.capitalRequired}</div>
                <div className="text-[32px] font-bold">{formatUsd(p.capitalRequired)}</div>
              </div>
              {user && (
                <form action={toggleSaveAction.bind(null, p.id)}>
                  <button
                    type="submit"
                    aria-pressed={data.saved}
                    aria-label={data.saved ? dict.projects.unsave : dict.projects.save}
                    className={`flex size-11 cursor-pointer items-center justify-center rounded-full border border-line ${data.saved ? "bg-lime-tint" : "bg-white"}`}
                  >
                    <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill={data.saved ? "#B7E236" : "none"} stroke="#021D57" strokeWidth="1.8" strokeLinejoin="round">
                      <path d="M6 3h12v18l-6-4-6 4z" />
                    </svg>
                  </button>
                </form>
              )}
            </div>
            <InterestBar
              thick
              label={fmt(dict.projects.interestOf, { pledged: formatUsd(data.pledged), capital: formatUsd(p.capitalRequired) })}
              pledged={data.pledged}
              capital={p.capitalRequired}
              footnote={fmt(dict.projects.interested, { count: data.investors })}
            />
            <InvestorActions lang={lang} dict={dict} data={data} isInvestor={isInvestor} loggedIn={!!user} verified={(user?.verificationLevel ?? 0) >= 1} />
            <p className="m-0 text-[13px] leading-[1.8] text-slate">{t.disclaimer}</p>
          </section>

          <section className="flex flex-col gap-2.5 rounded-[22px] border border-line bg-white p-5 text-[15px]">
            {[
              [t.partnerNeeded, L.partner[p.partnerType]],
              [t.dealForm, L.deal[p.dealForm]],
              [t.investmentLicense, p.investmentLicenseEligible === null ? t.underReview : p.investmentLicenseEligible ? t.yes : t.no],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3">
                <span className="text-slate">{k}</span>
                <span className="font-semibold">{v}</span>
              </div>
            ))}
          </section>
        </aside>
      </div>
    </main>
  );
}

function InvestorActions({
  lang,
  dict,
  data,
  isInvestor,
  loggedIn,
  verified,
}: {
  lang: Locale;
  dict: Awaited<ReturnType<typeof getDictionary>>;
  data: NonNullable<Awaited<ReturnType<typeof getProject>>>;
  isInvestor: boolean;
  loggedIn: boolean;
  verified: boolean;
}) {
  const t = dict.project;
  if (!data.visible) return null;
  if (!loggedIn) {
    return (
      <p className="m-0 rounded-[14px] bg-mist p-3.5 text-sm leading-[1.8]">
        <Link href={`/${lang}/login`} className="font-bold text-navy underline">
          {dict.nav.login}
        </Link>{" "}
        {t.loginToAct}
      </p>
    );
  }
  if (!isInvestor) return <p className="m-0 rounded-[14px] bg-mist p-3.5 text-sm leading-[1.8]">{t.investorsOnly}</p>;

  return (
    <>
      {data.introSent ? (
        <p className="m-0 rounded-[14px] bg-ok-tint p-3.5 text-[15px] leading-[1.7] font-semibold text-ok">{t.introSent}</p>
      ) : verified ? (
        <form action={requestIntroAction.bind(null, data.project.id)}>
          <SubmitButton className="min-h-[50px] w-full bg-navy text-base font-bold text-white">{t.introButton}</SubmitButton>
        </form>
      ) : (
        <p className="m-0 rounded-[14px] bg-warn-tint p-3.5 text-sm leading-[1.8] text-warn">{t.needsVerification}</p>
      )}
      <form action={registerInterestAction.bind(null, data.project.id)} className="flex flex-col gap-2 border-t border-line-2 pt-3.5">
        {data.myInterest !== null && (
          <p className="m-0 text-sm font-semibold text-ok">{fmt(t.interestYours, { amount: formatUsd(data.myInterest) })}</p>
        )}
        <label className="flex flex-col gap-1.5 text-sm text-slate-2">
          {t.interestTitle}: {t.interestAmount}
          <select
            name="amount"
            defaultValue={String(data.myInterest ?? 5000)}
            className="min-h-[46px] rounded-xl border border-[#C5CCDC] bg-white px-2.5 text-[15px] text-ink"
          >
            {[1000, 5000, 10000, 25000, 50000].map((a) => (
              <option key={a} value={a}>
                {formatUsd(a)}
              </option>
            ))}
          </select>
        </label>
        <SubmitButton className="border border-lime-deep bg-lime-tint text-ink">
          {data.myInterest !== null ? t.interestUpdate : t.interestButton}
        </SubmitButton>
      </form>
    </>
  );
}
