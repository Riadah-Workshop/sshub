// Run with: npm test (plain Node, nothing to install).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const LOCALES = ["ar", "en", "tr", "de"];
const load = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), "utf8"));
const web = Object.fromEntries(LOCALES.map((l) => [l, load(`src/lib/i18n/dictionaries/${l}.json`)]));

// Every leaf as "path.to.key" -> string.
function leaves(obj, prefix = "", out = {}) {
  for (const [k, v] of Object.entries(obj)) {
    if (v && typeof v === "object") leaves(v, `${prefix}${k}.`, out);
    else out[`${prefix}${k}`] = String(v);
  }
  return out;
}
const placeholders = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

test("every language has the same keys and the same {placeholders} as Arabic", () => {
  const ar = leaves(web.ar);
  for (const l of LOCALES.slice(1)) {
    const other = leaves(web[l]);
    assert.deepEqual(Object.keys(other).sort(), Object.keys(ar).sort(), `${l}.json keys differ from ar.json`);
    for (const [k, v] of Object.entries(ar)) assert.deepEqual(placeholders(other[k]), placeholders(v), `${l}: ${k}`);
  }
});

test("the app's copy of the website strings is up to date (cd mobile && npm run sync-strings)", () => {
  for (const l of LOCALES) assert.deepEqual(load(`mobile/src/lib/i18n/web/${l}.json`), web[l], `mobile/src/lib/i18n/web/${l}.json`);
});
