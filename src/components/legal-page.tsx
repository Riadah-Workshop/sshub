import type { LegalDoc } from "@/lib/legal/content";
import { SUPPORT_EMAIL } from "@/lib/constants";

// Privacy policy and terms of use share this layout. `textLang` is the language of the text itself
// (English for Turkish and German visitors), so the direction is right even on a right-to-left page.
export function LegalPage({ title, updated, doc, textLang }: { title: string; updated: string; doc: LegalDoc; textLang: "ar" | "en" }) {
  return (
    <main lang={textLang} dir={textLang === "ar" ? "rtl" : "ltr"} className="mx-auto flex max-w-[820px] flex-col gap-6 px-[5%] pt-10 pb-16">
      <header className="flex flex-col gap-2">
        <h1 className="m-0 text-[clamp(28px,3.6vw,40px)] font-bold">{title}</h1>
        <p className="m-0 text-sm text-slate">{updated}</p>
      </header>
      <p className="m-0 text-[17px] leading-[1.9] text-slate-2">{doc.intro}</p>
      {doc.sections.map((s) => (
        <section key={s.title} className="flex flex-col gap-2">
          <h2 className="m-0 text-xl font-bold">{s.title}</h2>
          {s.body.map((p) => (
            <p key={p} className="m-0 leading-[1.9] text-slate-2">
              {p}
            </p>
          ))}
        </section>
      ))}
      <p className="m-0">
        <a href={`mailto:${SUPPORT_EMAIL}`} dir="ltr" className="font-semibold text-navy underline">
          {SUPPORT_EMAIL}
        </a>
      </p>
    </main>
  );
}
