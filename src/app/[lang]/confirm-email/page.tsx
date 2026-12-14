import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ConfirmEmailChangeForm } from "@/components/account/confirm-email-form";
import { tokenIsLive } from "@/lib/auth/tokens";
import { getDictionary, type Dictionary } from "@/lib/i18n/dictionaries";
import { isLocale } from "@/lib/i18n/config";

export const metadata: Metadata = { referrer: "no-referrer", robots: { index: false } };

// Opened from the link sent to the new address. Takes a button press, like /verify-email.
export default async function ConfirmEmailPage({ params, searchParams }: PageProps<"/[lang]/confirm-email">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <main className="flex justify-center px-[5%] py-12">
      <div className="flex w-full max-w-[440px] flex-col gap-5 rounded-3xl border border-line bg-white p-7">
        <h1 className="m-0 text-3xl font-bold">{dict.auth.confirmEmail.title}</h1>
        <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl bg-mist" aria-hidden />}>
          <ConfirmBody lang={lang} dict={dict} searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function ConfirmBody({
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
  if (!(await tokenIsLive(token, "CHANGE_EMAIL"))) {
    return (
      <>
        <p role="alert" className="m-0 rounded-xl bg-danger-tint p-3 text-sm text-danger">
          {dict.auth.confirmEmail.expired}
        </p>
        <Link href={`/${lang}/account`} className="font-semibold text-navy underline">
          {dict.nav.settings}
        </Link>
      </>
    );
  }
  return <ConfirmEmailChangeForm lang={lang} t={dict.auth} token={token} />;
}
