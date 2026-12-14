import Link from "next/link";
import { notFound } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isLocale } from "@/lib/i18n/config";

export default async function LoginPage({ params }: PageProps<"/[lang]/login">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <main className="flex justify-center px-[5%] py-12">
      <div className="flex w-full max-w-[440px] flex-col gap-5 rounded-3xl border border-line bg-white p-7">
        <h1 className="m-0 text-3xl font-bold">{dict.auth.loginTitle}</h1>
        <LoginForm lang={lang} t={dict.auth} />
        <Link href={`/${lang}/forgot-password`} className="text-[15px] font-semibold text-navy underline">
          {dict.auth.forgotLink}
        </Link>
        <p className="m-0 text-[15px] text-slate">
          {dict.auth.noAccount}{" "}
          <Link href={`/${lang}/register`} className="font-semibold text-navy underline">
            {dict.nav.register}
          </Link>
        </p>
      </div>
    </main>
  );
}
