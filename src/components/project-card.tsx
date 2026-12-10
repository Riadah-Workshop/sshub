import Link from "next/link";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { fmt } from "@/lib/i18n/format";
import { formatUsd } from "@/lib/constants";
import { toggleSaveAction } from "@/lib/actions/projects";
import type { BadgeKind, PartnerType, ProjectStage } from "@/generated/prisma/enums";
import { InterestBar } from "./interest-bar";
import { StageTag } from "./stage-tag";

export type CardProject = {
  id: string;
  title: string;
  summary: string;
  sector: string;
  governorate: string;
  stage: ProjectStage;
  partnerType: PartnerType;
  capitalRequired: number;
  badges: BadgeKind[];
  pledged: number;
  investors: number;
  saved: boolean;
  match: number | null;
};

export function ProjectCard({ p, lang, dict, canSave }: { p: CardProject; lang: Locale; dict: Dictionary; canSave: boolean }) {
  const L = dict.labels;
  return (
    <article className="flex max-w-[440px] flex-[1_1_320px] flex-col gap-3 rounded-[20px] border border-line bg-white p-5">
      <div className="flex items-center gap-2">
        <StageTag stage={p.stage} label={L.stage[p.stage]} />
        <span className="text-[13px] text-slate">{L.sector[p.sector as keyof typeof L.sector] ?? p.sector}</span>
        {canSave && (
          <form action={toggleSaveAction.bind(null, p.id)} className="ms-auto">
            <button
              type="submit"
              aria-pressed={p.saved}
              aria-label={p.saved ? dict.projects.unsave : dict.projects.save}
              className={`flex size-11 cursor-pointer items-center justify-center rounded-full border border-line ${p.saved ? "bg-lime-tint" : "bg-white"}`}
            >
              <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill={p.saved ? "#B7E236" : "none"} stroke="#021D57" strokeWidth="1.8" strokeLinejoin="round">
                <path d="M6 3h12v18l-6-4-6 4z" />
              </svg>
            </button>
          </form>
        )}
      </div>
      <h3 className="m-0 text-xl leading-normal font-semibold">{p.title}</h3>
      <p className="m-0 text-sm leading-[1.8] text-slate-2">{p.summary}</p>
      {p.badges.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {p.badges.map((b) => (
            <span key={b} className="rounded-[10px] bg-mist px-2.5 py-0.5 text-xs text-navy">
              {L.badge[b]}
            </span>
          ))}
        </div>
      )}
      <InterestBar
        label={fmt(dict.projects.interestOf, { pledged: formatUsd(p.pledged), capital: formatUsd(p.capitalRequired) })}
        pledged={p.pledged}
        capital={p.capitalRequired}
        footnote={fmt(dict.projects.interested, { count: p.investors })}
      />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-line-2 pt-3 text-sm">
        <span>{L.governorate[p.governorate as keyof typeof L.governorate] ?? p.governorate}</span>
        <span className="text-slate">{L.partner[p.partnerType]}</span>
        {p.match !== null && (
          <span className="ms-auto rounded-[10px] bg-lime-tint px-2.5 py-0.5 text-[13px] font-semibold text-[#2E4300]">
            {fmt(dict.projects.match, { score: p.match })}
          </span>
        )}
      </div>
      <Link href={`/${lang}/projects/${p.id}`} className="rounded-full border border-navy p-3 text-center font-semibold text-navy hover:bg-mist">
        {dict.projects.details}
      </Link>
    </article>
  );
}
