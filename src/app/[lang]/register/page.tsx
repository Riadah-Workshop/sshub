import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RegisterForm } from "@/components/auth/register-form";
import { SIGNUP_ROLES } from "@/lib/constants";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isLocale } from "@/lib/i18n/config";

export default async function RegisterPage({ params, searchParams }: PageProps<"/[lang]/register">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <main className="flex justify-center px-[5%] py-10">
      <div className="flex w-full max-w-[860px] flex-col gap-5">
        <h1 className="m-0 text-[clamp(26px,3vw,34px)] font-bold">{dict.auth.registerTitle}</h1>
        <Suspense fallback={<div className="h-[520px] animate-pulse rounded-3xl bg-white" aria-hidden />}>
          <WithRole searchParams={searchParams}>
            {(role) => <RegisterForm lang={lang} t={dict.auth} labels={dict.labels} legal={{ accept: dict.legal.accept, terms: dict.footer.terms, privacy: dict.footer.privacy }} initialRole={role} />}
          </WithRole>
        </Suspense>
        <p className="m-0 text-[15px] text-slate">
          {dict.auth.haveAccount}{" "}
          <Link href={`/${lang}/login`} className="font-semibold text-navy underline">
            {dict.nav.login}
          </Link>
        </p>
      </div>
    </main>
  );
}

// ?role=INVESTOR preselects the account type (used by the home page buttons).
async function WithRole({
  searchParams,
  children,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  children: (role: (typeof SIGNUP_ROLES)[number] | null) => React.ReactNode;
}) {
  const role = (await searchParams).role;
  const valid = typeof role === "string" && (SIGNUP_ROLES as readonly string[]).includes(role);
  return children(valid ? (role as (typeof SIGNUP_ROLES)[number]) : null);
}
