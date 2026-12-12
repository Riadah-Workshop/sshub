import { router } from "expo-router";
import { Pressable, View } from "react-native";
import type { Badge, ProjectCard as Card, Stage } from "@/lib/api";
import { fmt, usd } from "@/lib/constants";
import { useI18n } from "@/lib/i18n";
import { colors, radius, shadow } from "@/lib/theme";
import { Text, tap } from "./ui";

const STAGE_TONE: Record<Stage, { bg: string; fg: string }> = {
  IDEA: { bg: colors.ideaTint, fg: colors.idea },
  EARLY: { bg: colors.earlyTint, fg: colors.early },
  FEASIBILITY: { bg: colors.limeTint, fg: colors.limeInk },
  EXISTING: { bg: colors.okTint, fg: colors.ok },
  STRUGGLING: { bg: colors.warnTint, fg: colors.warn },
};

export function StageTag({ stage }: { stage: Stage }) {
  const { t } = useI18n();
  const tone = STAGE_TONE[stage];
  return (
    <View style={{ backgroundColor: tone.bg, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3, alignSelf: "flex-start" }}>
      <Text weight="semibold" size={12} color={tone.fg}>
        {t.labels.stage[stage]}
      </Text>
    </View>
  );
}

export function Badges({ badges }: { badges: Badge[] }) {
  const { t } = useI18n();
  if (!badges.length) return null;
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
      {badges.map((b) => (
        <View key={b} style={{ flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: colors.mist, borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 3 }}>
          <Text size={11} color={colors.ok}>
            ●
          </Text>
          <Text weight="medium" size={12} color={colors.navy}>
            {t.labels.badge[b]}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function InterestBar({ pledged, capital, onNavy }: { pledged: number; capital: number; onNavy?: boolean }) {
  const { t } = useI18n();
  const pct = capital > 0 ? Math.min(100, Math.round((pledged / capital) * 100)) : 0;
  return (
    <View style={{ gap: 6 }} accessible accessibilityLabel={fmt(t.projects.interestOf, { pledged: usd(pledged), capital: usd(capital) })}>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: onNavy ? "rgba(255,255,255,0.14)" : colors.mist, overflow: "hidden" }}>
        <View style={{ width: `${Math.max(pct, pledged > 0 ? 3 : 0)}%`, height: "100%", borderRadius: 4, backgroundColor: colors.lime }} />
      </View>
      <Text size={12} color={onNavy ? colors.onNavy : colors.slate}>
        {fmt(t.projects.interestOf, { pledged: usd(pledged), capital: usd(capital) })}
      </Text>
    </View>
  );
}

export function MatchPill({ score, onNavy }: { score: number; onNavy?: boolean }) {
  const { t } = useI18n();
  return (
    <View style={{ backgroundColor: onNavy ? colors.lime : colors.navy, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 }}>
      <Text weight="semibold" size={12} color={onNavy ? colors.navyDeep : colors.lime}>
        {fmt(t.projects.match, { score })}
      </Text>
    </View>
  );
}

export function ProjectCard({ p, compact }: { p: Card; compact?: boolean }) {
  const { t } = useI18n();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${p.title}. ${t.labels.stage[p.stage]}. ${t.labels.governorate[p.governorate as keyof typeof t.labels.governorate] ?? p.governorate}`}
      onPress={() => {
        tap();
        router.push(`/project/${p.id}`);
      }}
      style={({ pressed }) => ({
        width: compact ? 280 : undefined,
        backgroundColor: colors.white,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.line2,
        padding: 18,
        gap: 12,
        transform: [{ scale: pressed ? 0.985 : 1 }],
        ...shadow.card,
      })}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <StageTag stage={p.stage} />
        <Text size={12} color={colors.slate}>
          {t.labels.governorate[p.governorate as keyof typeof t.labels.governorate] ?? p.governorate}
          {"  ·  "}
          {t.labels.sector[p.sector as keyof typeof t.labels.sector] ?? p.sector}
        </Text>
        {p.saved ? (
          <Text size={13} color={colors.limeDeep} style={{ marginStart: "auto" }}>
            ★
          </Text>
        ) : null}
      </View>
      <View style={{ gap: 4 }}>
        <Text weight="bold" size={17} numberOfLines={2}>
          {p.title}
        </Text>
        <Text size={14} color={colors.slate} numberOfLines={compact ? 2 : 3}>
          {p.summary}
        </Text>
      </View>
      <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 8 }}>
        <View>
          <Text size={12} color={colors.slate}>
            {t.project.capitalRequired}
          </Text>
          <Text weight="bold" size={20} color={colors.navy}>
            {usd(p.capitalRequired)}
          </Text>
        </View>
        {p.match != null ? <MatchPill score={p.match} /> : null}
      </View>
      <InterestBar pledged={p.pledged} capital={p.capitalRequired} />
      {!compact ? <Badges badges={p.badges} /> : null}
    </Pressable>
  );
}
