import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ForgotPasswordForm } from "@/components/auth/recovery-forms";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isLocale } from "@/lib/i18n/config";

export const metadata: Metadata = { robots: { index: false } };

export default async function ForgotPasswordPage({ params }: PageProps<"/[lang]/forgot-password">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <main className="flex justify-center px-[5%] py-12">
      <div className="flex w-full max-w-[440px] flex-col gap-5 rounded-3xl border border-line bg-white p-7">
        <h1 className="m-0 text-3xl font-bold">{dict.auth.forgot.title}</h1>
        <p className="m-0 text-[15px] text-slate">{dict.auth.forgot.intro}</p>
        <ForgotPasswordForm lang={lang} t={dict.auth} />
        <Link href={`/${lang}/login`} className="text-[15px] text-slate underline">
          {dict.auth.forgot.backToLogin}
        </Link>
      </div>
    </main>
  );
}
