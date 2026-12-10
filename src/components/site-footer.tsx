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
        {/* Terms, privacy and risk-disclosure pages are added once the legal texts are approved. */}
        <Link href={`/${lang}`} className="ms-auto py-1 text-white">
          www.sshub.com
        </Link>
      </footer>
    </>
  );
}
