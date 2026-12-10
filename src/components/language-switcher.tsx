"use client";

import { usePathname, useRouter } from "next/navigation";
import { localeNames, locales, type Locale } from "@/lib/i18n/config";

export function LanguageSwitcher({ lang, label }: { lang: Locale; label: string }) {
  const pathname = usePathname();
  const router = useRouter();
  return (
    <label className="relative">
      <span className="sr-only">{label}</span>
      <select
        value={lang}
        onChange={(e) => {
          const rest = pathname.split("/").slice(2).join("/");
          router.push(`/${e.target.value}${rest ? `/${rest}` : ""}`);
        }}
        className="min-h-11 cursor-pointer rounded-full border border-line bg-transparent px-3 text-sm text-ink"
      >
        {locales.map((l) => (
          <option key={l} value={l}>
            {localeNames[l]}
          </option>
        ))}
      </select>
    </label>
  );
}
