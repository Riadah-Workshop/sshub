import type { PartnerType, ProjectStage } from "@/generated/prisma/enums";

export type MatchProfile = {
  sectors: string[];
  governorates: string[];
  stages: ProjectStage[];
  partnerTypes: PartnerType[];
  budgetMin: number;
  budgetMax: number;
};

export type MatchProject = {
  sector: string;
  governorate: string;
  stage: ProjectStage;
  partnerType: PartnerType;
  capitalRequired: number;
};

// Weighted share (0-100) of an investor's stated preferences that a project meets.
// An empty preference list means "any", so it counts as a match.
export function matchScore(profile: MatchProfile, project: MatchProject): number {
  const has = <T,>(list: T[], v: T) => list.length === 0 || list.includes(v);
  const budgetFit =
    project.capitalRequired <= profile.budgetMax * 4 && project.capitalRequired >= profile.budgetMin
      ? 1
      : project.capitalRequired >= profile.budgetMin * 0.5
        ? 0.5
        : 0;
  const parts: [number, number][] = [
    [has(profile.sectors, project.sector) ? 1 : 0, 30],
    [has(profile.governorates, project.governorate) ? 1 : 0, 20],
    [has(profile.stages, project.stage) ? 1 : 0, 20],
    [has(profile.partnerTypes, project.partnerType) ? 1 : 0, 15],
    [budgetFit, 15],
  ];
  const total = parts.reduce((s, [, w]) => s + w, 0);
  return Math.round((parts.reduce((s, [v, w]) => s + v * w, 0) / total) * 100);
}
