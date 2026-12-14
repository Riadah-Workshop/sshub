import "server-only";

// Sends email through an HTTP email API with fetch (no extra package).
//   MAIL_PROVIDER  resend | postmark
//   MAIL_API_KEY   the provider's API key (Resend) or server token (Postmark)
//   MAIL_FROM      the sender, for example "SShub <no-reply@ss-hub.tech>" (the domain must be verified with the provider)
//   APP_URL        the site's public address for links in emails, for example https://www.ss-hub.tech
// When these aren't set, development prints each email to the server log instead of sending it,
// and production logs an error without the message (it may contain a sign-in link).

export type Mail = { to: string; subject: string; text: string; html: string };

const isProd = () => process.env.NODE_ENV === "production";

// The site's public address, used to build links. Never taken from the request's Host header,
// which a client can set to send people a link to another site.
export function appUrl(): string | null {
  const url = process.env.APP_URL?.trim().replace(/\/+$/, "");
  if (url && /^https?:\/\/[^/\s]+$/.test(url)) return url;
  return isProd() ? null : "http://localhost:3000";
}

export async function sendMail(mail: Mail): Promise<boolean> {
  const provider = process.env.MAIL_PROVIDER?.trim().toLowerCase();
  const key = process.env.MAIL_API_KEY?.trim();
  const from = process.env.MAIL_FROM?.trim();

  if (!provider || !key || !from) {
    if (!isProd()) {
      console.info(`[mail] Email is not configured, so this message was not sent.\nTo: ${mail.to}\nSubject: ${mail.subject}\n\n${mail.text}\n`);
      return true;
    }
    console.error(`[mail] Set MAIL_PROVIDER, MAIL_API_KEY and MAIL_FROM. Not sent: "${mail.subject}".`);
    return false;
  }

  try {
    let res: Response;
    if (provider === "resend") {
      res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: [mail.to], subject: mail.subject, text: mail.text, html: mail.html }),
        signal: AbortSignal.timeout(10_000),
      });
    } else if (provider === "postmark") {
      res = await fetch("https://api.postmarkapp.com/email", {
        method: "POST",
        headers: { "X-Postmark-Server-Token": key, Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ From: from, To: mail.to, Subject: mail.subject, TextBody: mail.text, HtmlBody: mail.html, MessageStream: "outbound" }),
        signal: AbortSignal.timeout(10_000),
      });
    } else {
      console.error(`[mail] Unknown MAIL_PROVIDER "${provider}". Use resend or postmark.`);
      return false;
    }
    if (!res.ok) {
      console.error(`[mail] ${provider} refused "${mail.subject}": HTTP ${res.status} ${(await res.text()).slice(0, 300)}`);
      return false;
    }
    return true;
  } catch (e) {
    console.error(`[mail] Couldn't reach ${provider} for "${mail.subject}":`, e);
    return false;
  }
}

// Sends without making the visitor wait, and without changing how long the request takes
// (a slower reply would reveal that an account exists). The server is a long-running Node
// process (Docker), so the promise finishes after the response.
export function sendMailInBackground(mail: Mail) {
  void sendMail(mail).catch((e) => console.error("[mail]", e));
}
