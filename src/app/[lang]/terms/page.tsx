import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LegalPage } from "@/components/legal-page";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isLocale } from "@/lib/i18n/config";
import { fmt } from "@/lib/i18n/format";
import { legalDoc } from "@/lib/legal/content";

export async function generateMetadata({ params }: PageProps<"/[lang]/terms">): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? { title: (await getDictionary(lang)).footer.terms } : {};
}

export default async function Page({ params }: PageProps<"/[lang]/terms">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const { doc, lang: textLang } = legalDoc("terms", lang);
  // The date and the heading follow the language of the text.
  const d = textLang === lang ? dict : await getDictionary(textLang);
  return <LegalPage title={d.footer.terms} updated={fmt(d.legal.updated, { date: doc.updated })} doc={doc} textLang={textLang} />;
}
