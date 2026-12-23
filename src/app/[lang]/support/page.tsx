import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SUPPORT_EMAIL } from "@/lib/constants";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isLocale } from "@/lib/i18n/config";

export async function generateMetadata({ params }: PageProps<"/[lang]/support">): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? { title: (await getDictionary(lang)).footer.support } : {};
}

// Support and contact: the App Store listing's support link, and the published contact details for reports.
export default async function Support({ params }: PageProps<"/[lang]/support">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const l = dict.legal;
  const blocks = [
    [l.deleteTitle, l.deleteText],
    [l.reportTitle, l.reportText],
  ] as const;
  return (
    <main className="mx-auto flex max-w-[820px] flex-col gap-6 px-[5%] pt-10 pb-16">
      <h1 className="m-0 text-[clamp(28px,3.6vw,40px)] font-bold">{dict.footer.support}</h1>
      <p className="m-0 text-[17px] leading-[1.9] text-slate-2">{l.supportIntro}</p>
      <section className="flex flex-col gap-2 rounded-[20px] border border-line bg-white p-[22px]">
        <h2 className="m-0 text-xl font-bold">{l.contactTitle}</h2>
        <p className="m-0 leading-[1.9] text-slate-2">{l.contactText}</p>
        <a href={`mailto:${SUPPORT_EMAIL}`} dir="ltr" className="self-start text-lg font-semibold text-navy underline">
          {SUPPORT_EMAIL}
        </a>
      </section>
      {blocks.map(([title, text]) => (
        <section key={title} className="flex flex-col gap-2">
          <h2 className="m-0 text-xl font-bold">{title}</h2>
          <p className="m-0 leading-[1.9] text-slate-2">{text}</p>
        </section>
      ))}
      <p className="m-0 flex flex-wrap gap-x-6 gap-y-2">
        <Link href={`/${lang}/privacy`} className="text-navy underline">
          {dict.footer.privacy}
        </Link>
        <Link href={`/${lang}/terms`} className="text-navy underline">
          {dict.footer.terms}
        </Link>
      </p>
    </main>
  );
}
