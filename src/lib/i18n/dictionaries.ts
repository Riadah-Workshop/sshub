import "server-only";
import type ar from "./dictionaries/ar.json";
import type { Locale } from "./config";

export type Dictionary = typeof ar;

// Every locale must have exactly the Arabic dictionary's shape; TypeScript enforces it here.
const loaders: Record<Locale, () => Promise<Dictionary>> = {
  ar: () => import("./dictionaries/ar.json").then((m) => m.default),
  en: () => import("./dictionaries/en.json").then((m) => m.default),
  tr: () => import("./dictionaries/tr.json").then((m) => m.default),
  de: () => import("./dictionaries/de.json").then((m) => m.default),
};

export function getDictionary(locale: Locale): Promise<Dictionary> {
  return loaders[locale]();
}
