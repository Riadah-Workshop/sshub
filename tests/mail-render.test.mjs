// Run with: npm test (plain Node, nothing to install).
import assert from "node:assert/strict";
import test from "node:test";
import { escapeHtml, renderEmail } from "../src/lib/mail-render.ts";

const base = { lang: "ar", dir: "rtl", subject: "إعادة تعيين كلمة المرور", footer: "SShub" };

test("text and HTML both carry the link", () => {
  const url = "https://www.ss-hub.tech/ar/reset-password?token=abc_DEF-123&x=1";
  const m = renderEmail({ ...base, paragraphs: ["مرحباً"], button: { label: "اختيار كلمة مرور جديدة", url } });
  assert.ok(m.text.includes(url));
  assert.ok(m.html.includes('href="https://www.ss-hub.tech/ar/reset-password?token=abc_DEF-123&amp;x=1"'));
  assert.ok(m.html.includes('dir="rtl"'));
  assert.equal(m.subject, base.subject);
});

test("user-controlled text can't inject HTML", () => {
  const m = renderEmail({ ...base, paragraphs: ['Hello <script>alert(1)</script> "name"'] });
  assert.ok(!m.html.includes("<script>"));
  assert.ok(m.html.includes("&lt;script&gt;"));
  assert.equal(escapeHtml(`<a href="x">'&'</a>`), "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
});

test("an email without a button has no link", () => {
  const m = renderEmail({ ...base, paragraphs: ["one", "two"], after: ["three"] });
  assert.ok(!m.html.includes("<a "));
  assert.equal(m.text, "one\n\ntwo\n\nthree\n\n--\n\nSShub");
});
