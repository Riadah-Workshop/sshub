import type { ProjectStage } from "@/generated/prisma/enums";

const STYLES: Record<ProjectStage, string> = {
  IDEA: "bg-[#E7F1FB] text-[#1F4E79]",
  EARLY: "bg-[#EFEDFF] text-[#473C8F]",
  FEASIBILITY: "bg-mist text-navy",
  EXISTING: "bg-ok-tint text-ok",
  STRUGGLING: "bg-warn-tint text-warn",
};

export function StageTag({ stage, label }: { stage: ProjectStage; label: string }) {
  return <span className={`rounded-xl px-3 py-1 text-[13px] font-semibold ${STYLES[stage]}`}>{label}</span>;
}
