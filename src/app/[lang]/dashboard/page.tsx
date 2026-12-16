import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ResendVerificationButton } from "@/components/auth/recovery-forms";
import { requireUser } from "@/lib/auth/dal";
import { formatUsd } from "@/lib/constants";
import { db } from "@/lib/db";
import { legalQueue, sharedWithMe } from "@/lib/services/advisor";
import { getDictionary, type Dictionary } from "@/lib/i18n/dictionaries";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { fmt } from "@/lib/i18n/format";

export default function DashboardPage({ params }: PageProps<"/[lang]/dashboard">) {
  return (
    <Suspense fallback={<div className="mx-[5%] my-10 h-[50vh] animate-pulse rounded-3xl bg-white" aria-hidden />}>
      <Dashboard params={params} />
    </Suspense>
  );
}

const card = "flex flex-col gap-3 rounded-[20px] border border-line bg-white p-[22px]";

async function Dashboard({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang);
  if (user.role === "ADMIN") redirect(`/${lang}/admin`);
  const dict = await getDictionary(lang);
  const d = dict.dashboard;

  return (
    <main className="flex flex-col gap-5 px-[5%] pt-8 pb-14">
      <h1 className="m-0 text-[clamp(26px,3vw,34px)] font-bold">{fmt(d.welcome, { name: user.username })}</h1>
      <p className="m-0 text-slate">{fmt(d.roleLine, { role: dict.labels.role[user.role], level: user.verificationLevel })}</p>
      {!user.emailVerified && (
        <div className="flex flex-col gap-3 rounded-2xl bg-warn-tint p-4 text-warn">
          <p className="m-0">{fmt(d.emailUnverified, { email: user.email })}</p>
          <ResendVerificationButton label={d.resendVerification} sent={d.verificationSent} rateLimited={dict.auth.errors.rateLimited} />
        </div>
      )}
      {user.status === "PENDING_APPROVAL" && <p className="m-0 rounded-2xl bg-warn-tint p-4 text-warn">{d.pending}</p>}
      {user.verificationLevel === 0 && <p className="m-0 rounded-2xl bg-mist p-4 text-navy">{d.verifyCta}</p>}

      {user.role === "OWNER" && <OwnerPanel lang={lang} dict={dict} userId={user.id} />}
      {user.role === "INVESTOR" && <InvestorPanel lang={lang} dict={dict} userId={user.id} />}
      {user.role === "INVESTOR" && <SharedReportsPanel lang={lang} dict={dict} user={user} />}
      {user.role === "LAWYER" && <LegalPanel lang={lang} dict={dict} user={user} />}
      {(user.role === "EFFORT" || user.role === "INVESTOR") && <SavedPanel lang={lang} dict={dict} userId={user.id} />}
      {user.role === "ADVISOR" && <p className={`${card} m-0 text-slate`}>{d.professionalSoon}</p>}
    </main>
  );
}

async function OwnerPanel({ lang, dict, userId }: { lang: Locale; dict: Dictionary; userId: string }) {
  const d = dict.dashboard;
  const [projects, questions] = await Promise.all([
    db.project.findMany({
      where: { ownerId: userId },
      orderBy: { createdAt: "desc" },
      select: { id: true, title: true, status: true, reviewNote: true, capitalRequired: true },
    }),
    db.question.findMany({
      where: { project: { ownerId: userId }, answer: null },
      orderBy: { createdAt: "asc" },
      select: { id: true, body: true, project: { select: { id: true, title: true } } },
    }),
  ]);
  return (
    <>
      <section className={card}>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="m-0 text-xl">{d.myProjects}</h2>
          <Link href={`/${lang}/projects/new`} className="ms-auto rounded-full bg-navy px-5 py-2.5 font-semibold text-white">
            {d.newProject}
          </Link>
        </div>
        {projects.length === 0 && <p className="m-0 text-slate">{d.noProjects}</p>}
        <ul className="m-0 flex list-none flex-col p-0">
          {projects.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line-2 py-3">
              <Link href={`/${lang}/projects/${p.id}`} className="font-semibold text-navy underline">
                {p.title}
              </Link>
              <span className="rounded-xl bg-mist px-2.5 py-0.5 text-[13px] text-navy">{dict.labels.status[p.status]}</span>
              <span className="text-sm text-slate">{formatUsd(p.capitalRequired)}</span>
              <Link href={`/${lang}/projects/${p.id}/advisor`} className="ms-auto rounded-full bg-lime-tint px-3.5 py-1.5 text-sm font-semibold text-[#2E4300]">
                {dict.advisor.open}
              </Link>
              {p.reviewNote && (
                <p className="m-0 w-full text-sm text-warn">
                  {dict.project.reviewNote}: {p.reviewNote}
                </p>
              )}
            </li>
          ))}
        </ul>
      </section>
      <section className={card}>
        <h2 className="m-0 text-xl">{d.questions}</h2>
        {questions.length === 0 && <p className="m-0 text-slate">{d.noQuestions}</p>}
        <ul className="m-0 flex list-none flex-col p-0">
          {questions.map((q) => (
            <li key={q.id} className="flex flex-col gap-1 border-t border-line-2 py-3">
              <Link href={`/${lang}/projects/${q.project.id}#qa`} className="text-sm text-navy underline">
                {q.project.title}
              </Link>
              <span>{q.body}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

async function SharedReportsPanel({ lang, dict, user }: { lang: Locale; dict: Dictionary; user: Awaited<ReturnType<typeof requireUser>> }) {
  const a = dict.advisor;
  const reports = await sharedWithMe(user);
  return (
    <section className={card}>
      <h2 className="m-0 text-xl">{a.investor.title}</h2>
      {reports.length === 0 && <p className="m-0 text-slate">{a.investor.empty}</p>}
      <ul className="m-0 flex list-none flex-col p-0">
        {reports.map((r) => (
          <li key={r.reportId} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line-2 py-3">
            <Link href={`/${lang}/advisor/reports/${r.reportId}`} className="font-semibold text-navy underline">
              {r.project.title}
            </Link>
            <span className="text-sm text-slate">{dict.labels.stage[r.project.stage]}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function LegalPanel({ lang, dict, user }: { lang: Locale; dict: Dictionary; user: Awaited<ReturnType<typeof requireUser>> }) {
  const a = dict.advisor;
  const reviews = await legalQueue(user);
  return (
    <section className={card}>
      <h2 className="m-0 text-xl">{a.lawyer.queue}</h2>
      {reviews.length === 0 && <p className="m-0 text-slate">{a.lawyer.empty}</p>}
      <ul className="m-0 flex list-none flex-col p-0">
        {reviews.map((v) => (
          <li key={v.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line-2 py-3">
            <span className="font-semibold">{v.project.title}</span>
            <span className="text-sm text-slate">{fmt(a.lawyer.from, { owner: v.owner })}</span>
            <span className="rounded-xl bg-mist px-2.5 py-0.5 text-[13px] text-navy">{a.legal.status[v.status]}</span>
            {v.status !== "DECLINED" && (
              <Link href={`/${lang}/advisor/reports/${v.reportId}`} className="ms-auto font-semibold text-navy underline">
                {a.lawyer.open}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

async function InvestorPanel({ lang, dict, userId }: { lang: Locale; dict: Dictionary; userId: string }) {
  const d = dict.dashboard;
  const interests = await db.interest.findMany({
    where: { investorId: userId },
    orderBy: { updatedAt: "desc" },
    select: { id: true, amount: true, project: { select: { id: true, title: true, status: true } } },
  });
  return (
    <section className={card}>
      <h2 className="m-0 text-xl">{d.interests}</h2>
      {interests.length === 0 && <p className="m-0 text-slate">{d.noInterests}</p>}
      <ul className="m-0 flex list-none flex-col p-0">
        {interests.map((i) => (
          <li key={i.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line-2 py-3">
            <Link href={`/${lang}/projects/${i.project.id}`} className="font-semibold text-navy underline">
              {i.project.title}
            </Link>
            <span className="text-sm">{formatUsd(i.amount)}</span>
            <span className="text-sm text-slate">{dict.labels.status[i.project.status]}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function SavedPanel({ lang, dict, userId }: { lang: Locale; dict: Dictionary; userId: string }) {
  const d = dict.dashboard;
  const saved = await db.savedProject.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: { project: { select: { id: true, title: true, governorate: true } } },
  });
  const L = dict.labels.governorate;
  return (
    <section className={card}>
      <h2 className="m-0 text-xl">{d.saved}</h2>
      {saved.length === 0 && <p className="m-0 text-slate">{d.noSaved}</p>}
      <ul className="m-0 flex list-none flex-col p-0">
        {saved.map(({ project: p }) => (
          <li key={p.id} className="flex flex-wrap items-center gap-x-4 border-t border-line-2 py-3">
            <Link href={`/${lang}/projects/${p.id}`} className="font-semibold text-navy underline">
              {p.title}
            </Link>
            <span className="text-sm text-slate">{L[p.governorate as keyof typeof L] ?? p.governorate}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
