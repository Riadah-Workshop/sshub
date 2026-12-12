import { getLocales } from "expo-localization";
import * as Updates from "expo-updates";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { DevSettings, I18nManager, Platform } from "react-native";
import { prefs } from "../storage";
import appAr from "./app/ar.json";
import appDe from "./app/de.json";
import appEn from "./app/en.json";
import appTr from "./app/tr.json";
import webAr from "./web/ar.json";
import webDe from "./web/de.json";
import webEn from "./web/en.json";
import webTr from "./web/tr.json";

export const LOCALES = ["ar", "en", "tr", "de"] as const;
export type Locale = (typeof LOCALES)[number];
export const LOCALE_NAMES: Record<Locale, string> = { ar: "العربية", en: "English", tr: "Türkçe", de: "Deutsch" };

// Website strings (shared with sshub's src/lib/i18n) plus app-only strings under `app`.
type Dict = typeof webAr & { app: typeof appAr };
const DICTS: Record<Locale, Dict> = {
  ar: { ...webAr, app: appAr },
  en: { ...webEn, app: appEn },
  tr: { ...webTr, app: appTr },
  de: { ...webDe, app: appDe },
};

const isLocale = (v: string | null | undefined): v is Locale => !!v && (LOCALES as readonly string[]).includes(v);

function deviceLocale(): Locale {
  for (const l of getLocales()) if (isLocale(l.languageCode)) return l.languageCode;
  return "ar";
}

type Ctx = { lang: Locale; t: Dict; rtl: boolean; setLang: (l: Locale) => Promise<void>; ready: boolean };
const I18nContext = createContext<Ctx | null>(null);

async function reload() {
  try {
    await Updates.reloadAsync();
  } catch {
    // In development builds expo-updates can't reload; fall back to the dev reloader.
    DevSettings.reload();
  }
}

// Native layout direction comes from I18nManager and needs a restart to change.
function applyDirection(lang: Locale): boolean {
  const rtl = lang === "ar";
  if (Platform.OS === "web") {
    if (typeof document !== "undefined") {
      document.documentElement.dir = rtl ? "rtl" : "ltr";
      document.documentElement.lang = lang;
    }
    return false;
  }
  if (I18nManager.isRTL !== rtl) {
    I18nManager.allowRTL(rtl);
    I18nManager.forceRTL(rtl);
    return true; // restart needed
  }
  return false;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Locale>("ar");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      const saved = await prefs.getLang();
      const initial = isLocale(saved) ? saved : deviceLocale();
      setLangState(initial);
      if (applyDirection(initial)) await reload();
      else setReady(true);
    })();
  }, []);

  const setLang = useCallback(async (l: Locale) => {
    await prefs.setLang(l);
    setLangState(l);
    if (applyDirection(l)) await reload();
  }, []);

  const value = useMemo(() => ({ lang, t: DICTS[lang], rtl: lang === "ar", setLang, ready }), [lang, setLang, ready]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}

export type { Dict };
