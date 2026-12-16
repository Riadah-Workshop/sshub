import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ReportView } from "@/components/advisor/report-view";
import { requireUser } from "@/lib/auth/dal";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isLocale } from "@/lib/i18n/config";
import { fmt } from "@/lib/i18n/format";
import { getReport } from "@/lib/services/advisor";

// One report: an earlier report for its owner, a report shared with an investor, or one a lawyer was asked to review.
export default function ReportPage({ params }: PageProps<"/[lang]/advisor/reports/[id]">) {
  return (
    <Suspense fallback={<div className="mx-[5%] my-10 h-[60vh] animate-pulse rounded-3xl bg-white" aria-hidden />}>
      <Report params={params} />
    </Suspense>
  );
}

async function Report({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const { lang, id } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang);
  const r = await getReport(user, id);
  if (!r.ok || r.report.status !== "READY" || !r.report.content) notFound();
  const dict = await getDictionary(lang);
  const a = dict.advisor;
  const report = r.report;
  const backHref = report.viewer === "owner" || report.viewer === "admin" ? `/${lang}/projects/${report.project.id}/advisor` : `/${lang}/dashboard`;

  return (
    <main className="flex flex-col gap-5 px-[5%] pt-7 pb-14">
      <Link href={backHref} className="self-start py-2 font-semibold text-navy">
        {report.viewer === "owner" || report.viewer === "admin" ? a.title : dict.nav.dashboard}
      </Link>
      <header className="flex flex-col gap-1">
        <p className="m-0 text-sm text-slate">{a.title}</p>
        <h1 className="m-0 text-[clamp(26px,3.4vw,38px)] font-bold">
          <Link href={`/${lang}/projects/${report.project.id}`} className="text-ink">
            {report.project.title}
          </Link>
        </h1>
        <p className="m-0 text-sm text-slate">{fmt(a.createdOn, { date: new Date(report.createdAt).toLocaleDateString(lang) })}</p>
      </header>
      <ReportView report={report} a={a} lang={lang} errors={dict.auth.errors as Record<string, string>} />
    </main>
  );
}
