import "server-only";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { dirOf, isLocale, type Locale } from "@/lib/i18n/config";
import { fmt } from "@/lib/i18n/format";
import { appUrl, sendMailInBackground } from "@/lib/mail";
import { renderEmail } from "@/lib/mail-render";

export type Recipient = { email: string; username: string; locale: string };

// verify / verifyReminder / reset carry a single-use link; passwordChanged links to "forgot password".
export type AccountMailKind = "verify" | "verifyReminder" | "reset" | "passwordChanged";

const PAGE: Record<AccountMailKind, string> = {
  verify: "verify-email",
  verifyReminder: "verify-email",
  reset: "reset-password",
  passwordChanged: "forgot-password",
};

async function build(to: Recipient, kind: AccountMailKind, token?: string) {
  const base = appUrl();
  if (!base) {
    console.error(`[mail] Set APP_URL (for example https://www.ss-hub.tech) so emails can link to the site. Not sent: ${kind}.`);
    return null;
  }
  const lang: Locale = isLocale(to.locale) ? to.locale : "ar";
  const e = (await getDictionary(lang)).email;
  const link = `${base}/${lang}/${PAGE[kind]}${token ? `?token=${encodeURIComponent(token)}` : ""}`;
  const hello = fmt(e.hello, { name: to.username });
  const common = { lang, dir: dirOf(lang), footer: e.footer };

  switch (kind) {
    case "verify":
    case "verifyReminder": {
      const t = kind === "verify" ? e.verify : { ...e.verify, ...e.verifyReminder };
      return renderEmail({ ...common, subject: t.subject, paragraphs: [hello, t.body], button: { label: e.verify.button, url: link }, after: [e.verify.expiry, e.ignore] });
    }
    case "reset":
      return renderEmail({ ...common, subject: e.reset.subject, paragraphs: [hello, e.reset.body], button: { label: e.reset.button, url: link }, after: [e.reset.expiry, e.ignore] });
    case "passwordChanged":
      return renderEmail({
        ...common,
        subject: e.passwordChanged.subject,
        paragraphs: [hello, e.passwordChanged.body, e.passwordChanged.notYou],
        button: { label: e.passwordChanged.button, url: link },
      });
  }
}

// Builds the email in the user's language and sends it in the background.
export function queueAccountMail(to: Recipient, kind: AccountMailKind, token?: string) {
  void build(to, kind, token)
    .then((m) => m && sendMailInBackground({ to: to.email, ...m }))
    .catch((e) => console.error("[mail]", e));
}
