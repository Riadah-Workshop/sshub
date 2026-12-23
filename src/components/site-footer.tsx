import Link from "next/link";
import { Suspense } from "react";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { FlagBand } from "./flag-band";

export function SiteFooter({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  return (
    <>
      <Suspense fallback={null}>
        <FlagBand label={dict.flag.label} />
      </Suspense>
      <footer className="relative z-10 flex flex-wrap items-center gap-x-6 gap-y-2 bg-navy px-[5%] py-6 text-[13px] text-[#C9D3EC]">
        <span>{dict.footer.disclaimer}</span>
        <nav className="flex flex-wrap gap-x-5 gap-y-1" aria-label={dict.footer.support}>
          {(["terms", "privacy", "support"] as const).map((k) => (
            <Link key={k} href={`/${lang}/${k}`} className="py-1 text-white underline">
              {dict.footer[k]}
            </Link>
          ))}
        </nav>
        <Link href={`/${lang}`} className="ms-auto py-1 text-white">
          www.sshub.com
        </Link>
      </footer>
    </>
  );
}
