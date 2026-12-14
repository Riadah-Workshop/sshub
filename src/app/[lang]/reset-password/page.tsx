import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/auth/recovery-forms";
import { tokenIsLive } from "@/lib/auth/tokens";
import { getDictionary, type Dictionary } from "@/lib/i18n/dictionaries";
import { isLocale } from "@/lib/i18n/config";

// The link carries a secret token: keep it out of the Referer header and out of search engines.
export const metadata: Metadata = { referrer: "no-referrer", robots: { index: false } };

export default async function ResetPasswordPage({ params, searchParams }: PageProps<"/[lang]/reset-password">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <main className="flex justify-center px-[5%] py-12">
      <div className="flex w-full max-w-[440px] flex-col gap-5 rounded-3xl border border-line bg-white p-7">
        <h1 className="m-0 text-3xl font-bold">{dict.auth.reset.title}</h1>
        <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-mist" aria-hidden />}>
          <ResetBody lang={lang} dict={dict} searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function ResetBody({
  lang,
  dict,
  searchParams,
}: {
  lang: string;
  dict: Dictionary;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = (await searchParams).token;
  const token = typeof raw === "string" ? raw : "";
  if (!(await tokenIsLive(token, "RESET_PASSWORD"))) {
    return (
      <>
        <p role="alert" className="m-0 rounded-xl bg-danger-tint p-3 text-sm text-danger">
          {dict.auth.reset.expired}
        </p>
        <Link href={`/${lang}/forgot-password`} className="font-semibold text-navy underline">
          {dict.auth.reset.requestNew}
        </Link>
      </>
    );
  }
  return <ResetPasswordForm lang={lang} t={dict.auth} token={token} />;
}
