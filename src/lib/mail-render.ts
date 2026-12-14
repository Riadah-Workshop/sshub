// Builds the plain-text and HTML versions of an account email. No imports, so it can be
// unit tested with plain Node (see tests/).

export type EmailContent = {
  lang: string;
  dir: "rtl" | "ltr";
  subject: string;
  paragraphs: string[];
  button?: { label: string; url: string };
  // Shown under the button, for example how long the link works.
  after?: string[];
  footer: string;
};

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ESCAPES[c]);
}

export function renderEmail(c: EmailContent): { subject: string; text: string; html: string } {
  const after = c.after ?? [];
  const text = [...c.paragraphs, ...(c.button ? [`${c.button.label}: ${c.button.url}`] : []), ...after, "--", c.footer].join("\n\n");

  const p = (t: string) => `<p style="margin:0 0 16px">${escapeHtml(t)}</p>`;
  const button = c.button
    ? `<p style="margin:24px 0"><a href="${escapeHtml(c.button.url)}" style="display:inline-block;background:#021D57;color:#ffffff;padding:12px 24px;border-radius:999px;text-decoration:none;font-weight:bold">${escapeHtml(c.button.label)}</a></p>` +
      `<p style="margin:0 0 16px;font-size:13px;color:#5B6478;word-break:break-all" dir="ltr">${escapeHtml(c.button.url)}</p>`
    : "";
  const html =
    `<!doctype html><html lang="${escapeHtml(c.lang)}" dir="${c.dir}"><head><meta charset="utf-8"><title>${escapeHtml(c.subject)}</title></head>` +
    `<body style="margin:0;padding:24px;background:#F3F5F9;font-family:Tahoma,Arial,sans-serif;color:#0B1530;font-size:15px;line-height:1.7">` +
    `<div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;padding:28px" dir="${c.dir}">` +
    `<p style="margin:0 0 20px;font-weight:bold;font-size:20px;color:#021D57">SShub</p>` +
    c.paragraphs.map(p).join("") +
    button +
    after.map(p).join("") +
    `<p style="margin:24px 0 0;font-size:12px;color:#5B6478">${escapeHtml(c.footer)}</p>` +
    `</div></body></html>`;
  return { subject: c.subject, text, html };
}
