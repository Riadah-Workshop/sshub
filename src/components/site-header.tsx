import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth/dal";
import { logoutAction } from "@/lib/actions/auth";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { LanguageSwitcher } from "./language-switcher";

const link = "rounded-full px-3 py-3 text-ink hover:text-navy-deep";

export function SiteHeader({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  return (
    <header className="sticky top-0 z-20 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-navy/10 bg-white/80 px-[5%] py-3 backdrop-blur-md backdrop-saturate-150">
      <Link href={`/${lang}`} className="flex items-center gap-3">
        <Image src="/brand/sshub-logo.png" alt="SShub" width={146} height={40} priority className="h-10 w-auto" />
        <span className="hidden text-sm text-slate sm:inline">{dict.nav.tagline}</span>
      </Link>
      <nav className="ms-auto flex flex-wrap items-center gap-1 text-[15px]">
        <Link href={`/${lang}#projects`} className={`${link} font-semibold`}>
          {dict.nav.projects}
        </Link>
        <Link href={`/${lang}#services`} className={link}>
          {dict.nav.services}
        </Link>
        <Suspense fallback={<span className="inline-block h-11 w-24" />}>
          <LanguageSwitcher lang={lang} label={dict.nav.language} />
        </Suspense>
        <Suspense fallback={<span className="inline-block h-11 w-32" />}>
          <AccountLinks lang={lang} dict={dict} />
        </Suspense>
      </nav>
    </header>
  );
}

// Reads the session, so it streams in behind its own boundary.
async function AccountLinks({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <>
        <Link href={`/${lang}/login`} className={link}>
          {dict.nav.login}
        </Link>
        <Link href={`/${lang}/register`} className="rounded-full bg-navy px-5 py-2.5 font-semibold text-white hover:bg-navy-deep">
          {dict.nav.register}
        </Link>
      </>
    );
  }
  return (
    <>
      {user.role === "ADMIN" && (
        <Link href={`/${lang}/admin`} className={link}>
          {dict.nav.admin}
        </Link>
      )}
      <Link href={`/${lang}/dashboard`} className="rounded-full bg-navy px-5 py-2.5 font-semibold text-white hover:bg-navy-deep">
        {dict.nav.dashboard}
      </Link>
      <Link href={`/${lang}/account`} className={link}>
        {dict.nav.settings}
      </Link>
      <form action={logoutAction.bind(null, lang)}>
        <button type="submit" className={`${link} cursor-pointer`}>
          {dict.nav.logout}
        </button>
      </form>
    </>
  );
}
