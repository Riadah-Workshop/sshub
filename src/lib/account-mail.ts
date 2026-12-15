import "server-only";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { dirOf, isLocale, type Locale } from "@/lib/i18n/config";
import { fmt } from "@/lib/i18n/format";
import { appUrl, sendMailInBackground } from "@/lib/mail";
import { renderEmail } from "@/lib/mail-render";

export type Recipient = { email: string; username: string; locale: string };

// verify / verifyReminder / reset / emailChange carry a single-use link; the notices link to "forgot password"
// (or the home page once the account is gone).
export type AccountMailKind =
  | "verify"
  | "verifyReminder"
  | "reset"
  | "passwordChanged"
  | "emailChange"
  | "emailChangeRequested"
  | "emailChanged"
  | "accountDeleted";

const PAGE: Record<AccountMailKind, string> = {
  verify: "verify-email",
  verifyReminder: "verify-email",
  reset: "reset-password",
  passwordChanged: "forgot-password",
  emailChange: "confirm-email",
  emailChangeRequested: "forgot-password",
  emailChanged: "forgot-password",
  accountDeleted: "",
};

async function build(to: Recipient, kind: AccountMailKind, token?: string, newEmail = "") {
  const base = appUrl();
  if (!base) {
    console.error(`[mail] Set APP_URL (for example https://www.ss-hub.tech) so emails can link to the site. Not sent: ${kind}.`);
    return null;
  }
  const lang: Locale = isLocale(to.locale) ? to.locale : "ar";
  const e = (await getDictionary(lang)).email;
  const link = `${base}/${lang}${PAGE[kind] ? `/${PAGE[kind]}` : ""}${token ? `?token=${encodeURIComponent(token)}` : ""}`;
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
    case "emailChange":
      return renderEmail({ ...common, subject: e.emailChange.subject, paragraphs: [hello, e.emailChange.body], button: { label: e.emailChange.button, url: link }, after: [e.emailChange.expiry, e.ignore] });
    case "emailChangeRequested":
    case "emailChanged": {
      const t = e[kind];
      return renderEmail({
        ...common,
        subject: t.subject,
        paragraphs: [hello, fmt(t.body, { email: newEmail }), e.passwordChanged.notYou],
        button: { label: e.passwordChanged.button, url: link },
      });
    }
    case "accountDeleted":
      return renderEmail({ ...common, subject: e.accountDeleted.subject, paragraphs: [hello, e.accountDeleted.body, e.accountDeleted.bye] });
  }
}

// Builds the email in the user's language and sends it in the background.
// newEmail fills {email} in the email-change notices sent to the old address.
export function queueAccountMail(to: Recipient, kind: AccountMailKind, token?: string, newEmail?: string) {
  void build(to, kind, token, newEmail)
    .then((m) => m && sendMailInBackground({ to: to.email, ...m }))
    .catch((e) => console.error("[mail]", e));
}
