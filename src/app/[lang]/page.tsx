import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { HeroMap } from "@/components/hero-map";
import { ProjectCard } from "@/components/project-card";
import { getCurrentUser } from "@/lib/auth/dal";
import { CAPITAL_CAPS, GOVERNORATES, PARTNER_TYPES, STAGES, formatUsd } from "@/lib/constants";
import { listProjects, parseFilters } from "@/lib/data/projects";
import { getDictionary, type Dictionary } from "@/lib/i18n/dictionaries";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { fmt } from "@/lib/i18n/format";

const Check = () => (
  <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#B7E236" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
    <path d="M5 12l5 5L20 7" />
  </svg>
);

const ICONS = {
  accelerator: "M5 19c1-4 3-6 6-8l2 2c-2 3-4 5-8 6zM11 11c2-5 5-7 9-7 0 4-2 7-7 9",
  incubator: "M12 20v-8M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 14c0-3 2-5 6-5 0 3-2 5-6 5zM7 20h10",
  consulting: "M4 5h16v11H10l-5 4v-4H4zM8 10h8",
  legal: "M12 4v16M8 20h8M5 8h14M5 8l-2.5 6a3 3 0 0 0 5 0zM19 8l-2.5 6a3 3 0 0 0 5 0z",
  crowdfunding: "M5 9a3 3 0 1 0 6 0 3 3 0 1 0-6 0M13 9a3 3 0 1 0 6 0 3 3 0 1 0-6 0M3 19c0-3 2-5 5-5s5 2 5 5M13 15c1-1 2-1 3-1 3 0 5 2 5 5",
} as const;

export default async function HomePage({ params, searchParams }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const h = dict.home;

  return (
    <main>
      <section className="flex flex-wrap items-center gap-10 overflow-hidden bg-navy px-[5%] pt-14 pb-16 text-white">
        <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-5">
          <h1 className="m-0 max-w-[620px] text-[clamp(32px,4.4vw,54px)] leading-tight font-bold">{h.heroTitle}</h1>
          <p className="m-0 max-w-[560px] text-lg leading-[1.9] font-light text-on-navy">{h.heroText}</p>
          <div className="flex flex-wrap gap-3">
            <Link href={`/${lang}/register?role=INVESTOR`} className="rounded-full bg-lime px-6 py-3.5 font-bold text-navy hover:bg-lime-deep">
              {h.ctaInvestor}
            </Link>
            <Link href={`/${lang}/register?role=OWNER`} className="rounded-full border border-white/40 px-6 py-3.5 font-medium text-white hover:bg-white/10">
              {h.ctaOwner}
            </Link>
          </div>
          <ul className="mt-1.5 flex list-none flex-col gap-2.5 p-0 text-[15px] text-on-navy">
            {h.trust.map((t) => (
              <li key={t} className="flex items-center gap-2.5">
                <Check />
                {t}
              </li>
            ))}
          </ul>
        </div>
        <HeroMap dict={dict} />
      </section>

      <section aria-labelledby="how" className="flex flex-col gap-6 px-[5%] pt-12 pb-4">
        <h2 id="how" className="m-0 text-[26px] font-bold">
          {h.howTitle}
        </h2>
        <ol className="m-0 flex list-none flex-wrap gap-6 p-0">
          {h.steps.map((s, i) => (
            <li key={s.title} className="flex flex-[1_1_210px] flex-col gap-2.5 border-t-2 border-line pt-4">
              <span
                className={`-mt-[35px] flex size-9 items-center justify-center rounded-full font-bold ${i === h.steps.length - 1 ? "bg-lime text-navy" : "bg-navy text-lime"}`}
              >
                {i + 1}
              </span>
              <h3 className="m-0 text-[17px]">{s.title}</h3>
              <p className="m-0 text-sm leading-[1.8] text-slate">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <Services lang={lang} dict={dict} />

      <section id="projects" aria-labelledby="projects-h" className="flex flex-col gap-5 px-[5%] pt-12 pb-14">
        <h2 id="projects-h" className="m-0 text-[26px] font-bold">
          {dict.projects.title}
        </h2>
        <Suspense fallback={<ProjectsSkeleton />}>
          <ProjectsSection lang={lang} dict={dict} searchParams={searchParams} />
        </Suspense>
      </section>
    </main>
  );
}

function Services({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const s = dict.home.services;
  const small = [
    { key: "accelerator", href: `/${lang}/register?role=OWNER` },
    { key: "incubator", href: `/${lang}/register?role=OWNER` },
    { key: "consulting", href: `/${lang}/register?role=ADVISOR` },
    { key: "legal", href: `/${lang}/register?role=LAWYER` },
  ] as const;
  return (
    <section id="services" aria-labelledby="services-h" className="flex flex-col gap-5 px-[5%] pt-10 pb-4">
      <h2 id="services-h" className="m-0 text-[26px] font-bold">
        {dict.home.servicesTitle}
      </h2>
      <div className="flex flex-wrap gap-4">
        <article className="flex min-h-[250px] flex-[2_1_440px] flex-col gap-3 rounded-3xl bg-navy p-7 text-white">
          <svg aria-hidden width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#B7E236" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 19V11M10 19V8M15 19v-6M4 19h16M5 7l5-3 5 4 5-4" />
          </svg>
          <h3 className="m-0 text-2xl">{s.investment.title}</h3>
          <p className="m-0 max-w-[460px] flex-1 leading-[1.9] text-on-navy">{s.investment.text}</p>
          <Link href={`/${lang}#projects`} className="self-start rounded-full bg-lime px-5 py-3 font-bold text-navy hover:bg-lime-deep">
            {s.investment.cta}
          </Link>
        </article>
        {small.map(({ key, href }) => (
          <article key={key} className="flex flex-[1_1_230px] flex-col gap-2.5 rounded-[18px] border border-line bg-white p-5">
            <svg aria-hidden width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#021D57" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d={ICONS[key]} />
            </svg>
            <h3 className="m-0 text-lg">{s[key].title}</h3>
            <p className="m-0 flex-1 text-sm leading-[1.8] text-slate-2">{s[key].text}</p>
            <Link href={href} className="py-2.5 font-bold text-navy">
              {s[key].cta}
            </Link>
          </article>
        ))}
        <article className="flex flex-[1_1_230px] flex-col gap-2.5 rounded-[18px] border border-lime-line bg-lime-tint p-5">
          <svg aria-hidden width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#021D57" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d={ICONS.crowdfunding} />
          </svg>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="m-0 text-lg">{s.crowdfunding.title}</h3>
            <span className="rounded-xl bg-navy px-2.5 py-0.5 text-xs font-bold text-lime">{dict.home.soon}</span>
          </div>
          <p className="m-0 flex-1 text-sm leading-[1.8] text-slate-2">{s.crowdfunding.text}</p>
        </article>
      </div>
    </section>
  );
}

async function ProjectsSection({
  lang,
  dict,
  searchParams,
}: {
  lang: Locale;
  dict: Dictionary;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = parseFilters(await searchParams);
  const user = await getCurrentUser();
  const { rows, canSave, hasProfile } = await listProjects(filters, user);
  const P = dict.projects;
  const L = dict.labels;
  const select = "min-h-11 rounded-[10px] border border-[#C5CCDC] bg-white px-2.5 text-[15px] text-ink";
  const label = "flex flex-[1_1_180px] flex-col gap-1.5 text-[13px] text-slate";

  return (
    <>
      {/* A plain GET form: filtering works without JavaScript. */}
      <form action={`/${lang}`} method="get" className="flex flex-col gap-3.5 rounded-[18px] border border-line bg-white p-4">
        <div className="flex flex-wrap gap-3">
          <label className={label}>
            {P.stage}
            <select name="stage" defaultValue={filters.stage ?? ""} className={select}>
              <option value="">{P.all}</option>
              {STAGES.map((s) => (
                <option key={s} value={s}>
                  {L.stage[s]}
                </option>
              ))}
            </select>
          </label>
          <label className={label}>
            {P.governorate}
            <select name="gov" defaultValue={filters.governorate ?? ""} className={select}>
              <option value="">{P.allGovernorates}</option>
              {GOVERNORATES.map((g) => (
                <option key={g} value={g}>
                  {L.governorate[g]}
                </option>
              ))}
            </select>
          </label>
          <label className={label}>
            {P.partner}
            <select name="partner" defaultValue={filters.partner ?? ""} className={select}>
              <option value="">{P.allPartners}</option>
              {PARTNER_TYPES.map((t) => (
                <option key={t} value={t}>
                  {L.partner[t]}
                </option>
              ))}
            </select>
          </label>
          <label className={label}>
            {P.capitalMax}
            <select name="cap" defaultValue={filters.capMax ? String(filters.capMax) : ""} className={select}>
              <option value="">{P.noLimit}</option>
              {CAPITAL_CAPS.map((c) => (
                <option key={c} value={c}>
                  {formatUsd(c)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {hasProfile && (
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-[15px]">
              <input type="checkbox" name="sort" value="match" defaultChecked={filters.sortMatch} className="size-5 accent-navy" />
              {P.sortMatch}
            </label>
          )}
          <button type="submit" className="ms-auto min-h-11 cursor-pointer rounded-full bg-navy px-6 font-semibold text-white hover:bg-navy-deep">
            {P.apply}
          </button>
        </div>
      </form>

      <p className="m-0 text-sm text-slate" aria-live="polite">
        {fmt(P.count, { count: rows.length })}
      </p>

      {rows.length === 0 ? (
        <div className="rounded-[18px] border border-dashed border-[#C5CCDC] bg-white p-8 text-center text-slate">{P.empty}</div>
      ) : (
        <div className="flex flex-wrap gap-[18px]">
          {rows.map((p) => (
            <ProjectCard key={p.id} p={p} lang={lang} dict={dict} canSave={canSave} />
          ))}
        </div>
      )}
    </>
  );
}

function ProjectsSkeleton() {
  return (
    <div className="flex flex-wrap gap-[18px]" aria-hidden>
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-[420px] max-w-[440px] flex-[1_1_320px] animate-pulse rounded-[20px] bg-white" />
      ))}
    </div>
  );
}
