// Copies the website's dictionaries into the app so both always use the same wording.
// Run from mobile/: npm run sync-strings
import { copyFileSync } from "node:fs";
for (const l of ["ar", "en", "tr", "de"]) copyFileSync(`../src/lib/i18n/dictionaries/${l}.json`, `src/lib/i18n/web/${l}.json`);
console.log("Strings copied from the website.");
