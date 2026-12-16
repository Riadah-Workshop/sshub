import "server-only";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { dirOf, isLocale, type Locale } from "@/lib/i18n/config";
import { fmt } from "@/lib/i18n/format";
import { appUrl, sendMailInBackground } from "@/lib/mail";
import { renderEmail } from "@/lib/mail-render";

type To = { email: string; username: string; locale: string };
export type AdvisorMailKind = "reportReady" | "reportShared" | "legalRequested" | "legalDone";

// Short notices for the advisor. Each links to the report page on the website (the app has the same screens).
export function queueAdvisorMail(to: To, kind: AdvisorMailKind, vars: { project: string; reportId: string; projectId: string }) {
  void (async () => {
    const base = appUrl();
    if (!base) return console.error(`[mail] Set APP_URL so advisor emails can link to the site. Not sent: ${kind}.`);
    const lang: Locale = isLocale(to.locale) ? to.locale : "ar";
    const d = await getDictionary(lang);
    const e = d.email;
    const t = d.advisor.mail[kind];
    const path = kind === "legalRequested" ? `/${lang}/advisor/reports/${vars.reportId}` : kind === "reportShared" ? `/${lang}/advisor/reports/${vars.reportId}` : `/${lang}/projects/${vars.projectId}/advisor`;
    const m = renderEmail({
      lang,
      dir: dirOf(lang),
      subject: fmt(t.subject, { project: vars.project }),
      paragraphs: [fmt(e.hello, { name: to.username }), fmt(t.body, { project: vars.project })],
      button: { label: t.button, url: `${base}${path}` },
      footer: e.footer,
    });
    sendMailInBackground({ to: to.email, ...m });
  })().catch((err) => console.error("[mail]", err));
}
