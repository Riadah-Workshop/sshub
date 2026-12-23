import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SubmitButton } from "@/components/submit-button";
import { approveProfessionalAction, resolveReportAction, reviewProjectAction, toggleSettingAction } from "@/lib/actions/admin";
import { requireRole } from "@/lib/auth/dal";
import { formatUsd } from "@/lib/constants";
import { db } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isLocale } from "@/lib/i18n/config";
import { fmt } from "@/lib/i18n/format";
import { openReports } from "@/lib/services/moderation";
import { getSiteSettings } from "@/lib/settings";

export default function AdminPage({ params }: PageProps<"/[lang]/admin">) {
  return (
    <Suspense fallback={<div className="mx-[5%] my-10 h-[70vh] animate-pulse rounded-3xl bg-white" aria-hidden />}>
      <Admin params={params} />
    </Suspense>
  );
}

const card = "flex flex-col gap-3 rounded-[20px] border border-line bg-white p-[22px]";

async function Admin({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, ["ADMIN"]);
  const dict = await getDictionary(lang);
  const a = dict.admin;
  const L = dict.labels;

  const [reports, counts, queue, professionals, settings, audit] = await Promise.all([
    openReports(),
    db.project.groupBy({ by: ["status"], _count: true }),
    db.project.findMany({
      where: { status: "PENDING_REVIEW" },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        title: true,
        stage: true,
        governorate: true,
        capitalRequired: true,
        debtsDisclosure: true,
        owner: { select: { username: true, verificationLevel: true } },
      },
    }),
    db.user.findMany({
      where: { status: "PENDING_APPROVAL" },
      orderBy: { createdAt: "asc" },
      select: { id: true, username: true, role: true, country: true, professionalProfile: true },
    }),
    getSiteSettings(),
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 20, include: { actor: { select: { username: true } } } }),
  ]);
  const count = (s: string) => counts.find((c) => c.status === s)?._count ?? 0;
  const stats = [
    [a.pendingReview, count("PENDING_REVIEW")],
    [a.published, count("PUBLISHED")],
    [a.changes, count("CHANGES_REQUESTED")],
    [a.rejected, count("REJECTED")],
  ] as const;
  const toggles = [
    ["flagBanner", a.flagBanner, a.flagBannerHint],
    ["visitorTour", a.visitorTour, a.visitorTourHint],
    ["accountGuide", a.accountGuide, a.accountGuideHint],
  ] as const;

  return (
    <main className="flex flex-col gap-6 px-[5%] pt-8 pb-14">
      <h1 className="m-0 text-[clamp(26px,3vw,34px)] font-bold">{a.title}</h1>
      <dl className="m-0 flex flex-wrap gap-3">
        {stats.map(([label, n]) => (
          <div key={label} className="flex-[1_1_160px] rounded-2xl border border-line bg-white p-4">
            <dt className="text-[13px] text-slate">{label}</dt>
            <dd className="m-0 text-3xl font-bold">{n}</dd>
          </div>
        ))}
      </dl>

      <section className={card} aria-labelledby="queue">
        <h2 id="queue" className="m-0 text-xl">
          {a.queue}
        </h2>
        {queue.length === 0 && <p className="m-0 text-slate">{a.queueEmpty}</p>}
        {queue.map((p) => (
          <article key={p.id} className="flex flex-col gap-2.5 border-t border-line-2 pt-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <Link href={`/${lang}/projects/${p.id}`} className="text-lg font-semibold text-navy underline">
                {p.title}
              </Link>
              <span className="text-sm text-slate">{L.stage[p.stage]}</span>
              <span className="text-sm text-slate">{L.governorate[p.governorate as keyof typeof L.governorate] ?? p.governorate}</span>
              <span className="text-sm">{formatUsd(p.capitalRequired)}</span>
              <span className="text-sm text-slate">
                {p.owner.username} (L{p.owner.verificationLevel})
              </span>
            </div>
            <form action={reviewProjectAction.bind(null, p.id)} className="flex flex-col gap-2">
              <label className="flex flex-col gap-1.5 text-sm text-slate-2">
                {a.note}
                <textarea name="note" maxLength={1000} className="min-h-16 rounded-xl border border-[#C5CCDC] p-2.5 text-[15px] text-ink" />
              </label>
              <div className="flex flex-wrap gap-2">
                <SubmitButton name="decision" value="approve" className="bg-navy text-white">
                  {a.approve}
                </SubmitButton>
                <SubmitButton name="decision" value="changes" className="border border-[#C5CCDC] bg-white text-ink">
                  {a.requestChanges}
                </SubmitButton>
                <SubmitButton name="decision" value="reject" className="border border-[#C5CCDC] bg-white text-danger">
                  {a.reject}
                </SubmitButton>
              </div>
            </form>
          </article>
        ))}
      </section>

      <section className={card} aria-labelledby="reports">
        <h2 id="reports" className="m-0 text-xl">
          {a.reports} ({reports.length})
        </h2>
        {reports.length === 0 && <p className="m-0 text-slate">{a.reportsEmpty}</p>}
        {reports.map((r) => (
          <article key={r.id} className="flex flex-col gap-2 border-t border-line-2 pt-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate">
              <span className="font-semibold text-ink">{r.targetType === "PROJECT" ? a.reportProject : a.reportQuestion}</span>
              <span className="rounded-full bg-warn-tint px-2.5 py-0.5 text-warn">{dict.moderation.reasons[r.reason]}</span>
              <span>{fmt(a.reportBy, { user: r.reporter })}</span>
              {r.author && <span>@{r.author}</span>}
            </div>
            {r.text === null ? (
              <p className="m-0 text-slate">{a.reportGone}</p>
            ) : r.projectId ? (
              <Link href={`/${lang}/projects/${r.projectId}`} className="text-navy underline">
                {r.text}
              </Link>
            ) : (
              <p className="m-0">{r.text}</p>
            )}
            {r.details && <p className="m-0 text-sm text-slate-2">{r.details}</p>}
            <form action={resolveReportAction.bind(null, r.id)} className="flex flex-wrap gap-2">
              <SubmitButton name="decision" value="remove" className="border border-[#C5CCDC] bg-white text-danger">
                {a.reportRemove}
              </SubmitButton>
              <SubmitButton name="decision" value="dismiss" className="border border-[#C5CCDC] bg-white text-ink">
                {a.reportDismiss}
              </SubmitButton>
            </form>
          </article>
        ))}
      </section>

      <section className={card} aria-labelledby="pros">
        <h2 id="pros" className="m-0 text-xl">
          {a.professionals}
        </h2>
        {professionals.length === 0 && <p className="m-0 text-slate">{a.professionalsEmpty}</p>}
        {professionals.map((u) => (
          <div key={u.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line-2 py-3">
            <span className="font-semibold">{u.username}</span>
            <span className="text-sm text-slate">{L.role[u.role]}</span>
            <span className="text-sm text-slate">{u.professionalProfile?.specialty}</span>
            {u.professionalProfile?.barNumber && (
              <span className="text-sm" dir="ltr">
                {u.professionalProfile.barAssociation} #{u.professionalProfile.barNumber}
              </span>
            )}
            <form action={approveProfessionalAction.bind(null, u.id)} className="ms-auto">
              <SubmitButton className="border border-navy bg-white text-navy">{a.approveProfessional}</SubmitButton>
            </form>
          </div>
        ))}
      </section>

      <section className={card} aria-labelledby="settings">
        <h2 id="settings" className="m-0 text-xl">
          {a.settings}
        </h2>
        {toggles.map(([key, label, hint]) => {
          const on = settings[key];
          return (
            <div key={key} className="flex items-center gap-4 border-t border-line-2 py-3">
              <div className="flex flex-1 flex-col gap-0.5">
                <span className="text-[15px] font-semibold">{label}</span>
                <span className="text-[13px] leading-[1.7] text-slate">{hint}</span>
              </div>
              <form action={toggleSettingAction.bind(null, key)}>
                <button
                  type="submit"
                  role="switch"
                  aria-checked={on}
                  aria-label={label}
                  className={`flex h-8 w-14 cursor-pointer rounded-full p-[3px] ${on ? "justify-start bg-navy" : "justify-end bg-[#C5CCDC]"}`}
                >
                  <span className="size-[26px] rounded-full bg-white shadow" />
                  <span className="sr-only">{on ? a.on : a.off}</span>
                </button>
              </form>
            </div>
          );
        })}
      </section>

      <section className={card} aria-labelledby="audit">
        <h2 id="audit" className="m-0 text-xl">
          {a.audit}
        </h2>
        {audit.length === 0 && <p className="m-0 text-slate">{a.auditEmpty}</p>}
        <ul className="m-0 flex list-none flex-col p-0 text-sm">
          {audit.map((e) => (
            <li key={e.id} className="flex flex-wrap gap-x-3 border-t border-line-2 py-2" dir="ltr">
              <time className="text-slate">{e.createdAt.toISOString().slice(0, 16).replace("T", " ")}</time>
              <span>{e.actor?.username ?? "system"}</span>
              <span className="font-semibold">{e.action}</span>
              <span className="text-slate">
                {e.targetType} {e.targetId.slice(0, 8)}
              </span>
              {e.detail && <span>{e.detail}</span>}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
