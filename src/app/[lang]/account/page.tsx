import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DeleteAccountForm, EmailForm, PasswordForm, ProfileForm, SessionsForm } from "@/components/account/settings-forms";
import { requireUser } from "@/lib/auth/dal";
import { db } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isLocale } from "@/lib/i18n/config";

export const metadata: Metadata = { robots: { index: false } };

export default function AccountPage({ params }: PageProps<"/[lang]/account">) {
  return (
    <Suspense fallback={<div className="mx-[5%] my-10 h-[50vh] animate-pulse rounded-3xl bg-white" aria-hidden />}>
      <Account params={params} />
    </Suspense>
  );
}

const card = "flex flex-col gap-4 rounded-[20px] border border-line bg-white p-[22px]";
const h2 = "m-0 text-xl";

async function Account({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const current = await requireUser(lang);
  const [dict, user] = await Promise.all([
    getDictionary(lang),
    db.user.findUniqueOrThrow({ where: { id: current.id }, select: { username: true, phone: true, country: true, city: true } }),
  ]);
  const t = dict.account;

  return (
    <main className="flex flex-col gap-5 px-[5%] pt-8 pb-14">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="m-0 text-[clamp(26px,3vw,34px)] font-bold">{t.title}</h1>
        <Link href={`/${lang}/${current.role === "ADMIN" ? "admin" : "dashboard"}`} className="ms-auto font-semibold text-navy underline">
          {current.role === "ADMIN" ? dict.nav.admin : dict.nav.dashboard}
        </Link>
      </div>

      <section className={card} aria-labelledby="profile">
        <h2 id="profile" className={h2}>
          {t.profile.title}
        </h2>
        <ProfileForm t={t} auth={dict.auth} user={user} />
      </section>

      <section className={card} aria-labelledby="email">
        <h2 id="email" className={h2}>
          {t.email.title}
        </h2>
        <EmailForm t={t} auth={dict.auth} email={current.email} verified={current.emailVerified} />
      </section>

      <section className={card} aria-labelledby="password">
        <h2 id="password" className={h2}>
          {t.password.title}
        </h2>
        <PasswordForm t={t} auth={dict.auth} email={current.email} />
      </section>

      <section className={card} aria-labelledby="sessions">
        <h2 id="sessions" className={h2}>
          {t.sessions.title}
        </h2>
        <SessionsForm t={t} auth={dict.auth} />
      </section>

      <section className={card} aria-labelledby="data">
        <h2 id="data" className={h2}>
          {t.data.title}
        </h2>
        <p className="m-0 text-[15px] text-slate">{t.data.intro}</p>
        {/* A plain link: the route sends the file as a download. */}
        <a href={`/${lang}/account/export`} download className="flex min-h-12 items-center self-start rounded-full border border-navy px-6 font-semibold text-navy">
          {t.data.button}
        </a>
      </section>

      <section className={`${card} border-danger/30`} aria-labelledby="delete">
        <h2 id="delete" className={`${h2} text-danger`}>
          {t.delete.title}
        </h2>
        {current.role === "ADMIN" ? <p className="m-0 text-[15px] text-slate">{dict.auth.errors.adminDelete}</p> : <DeleteAccountForm lang={lang} t={t} auth={dict.auth} />}
      </section>
    </main>
  );
}
