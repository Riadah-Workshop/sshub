import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Check, ChipGroup, LinkText, Text } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { CAPITAL_CAPS, GOVERNORATES, PARTNER_TYPES, STAGES, usd } from "@/lib/constants";
import { useI18n } from "@/lib/i18n";
import { filterStore, type Filters } from "@/lib/queries";
import { colors } from "@/lib/theme";

export default function FilterSheet() {
  const { t } = useI18n();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [f, setF] = useState<Filters>(filterStore.get());
  const pick = (k: keyof Filters) => (v: string | string[]) => setF((p) => ({ ...p, [k]: p[k] === v ? undefined : (v as string) }));

  return (
    <View style={{ flex: 1, backgroundColor: colors.white }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, paddingBottom: 8 }}>
        <Text weight="bold" size={20} accessibilityRole="header">
          {t.app.filters.title}
        </Text>
        <LinkText label={t.app.filters.reset} onPress={() => setF({})} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 22 }}>
        <ChipGroup label={t.projects.stage} options={STAGES.map((s) => ({ value: s, label: t.labels.stage[s] }))} value={f.stage ?? null} onChange={pick("stage")} />
        <ChipGroup label={t.projects.governorate} options={GOVERNORATES.map((g) => ({ value: g, label: t.labels.governorate[g] }))} value={f.gov ?? null} onChange={pick("gov")} />
        <ChipGroup label={t.projects.partner} options={PARTNER_TYPES.map((p) => ({ value: p, label: t.labels.partner[p] }))} value={f.partner ?? null} onChange={pick("partner")} />
        <ChipGroup label={t.projects.capitalMax} options={CAPITAL_CAPS.map((c) => ({ value: String(c), label: usd(c) }))} value={f.cap ?? null} onChange={pick("cap")} />
        {user?.role === "INVESTOR" ? <Check label={t.app.filters.sortMatch} value={f.sort === "match"} onChange={(on) => setF((p) => ({ ...p, sort: on ? "match" : undefined }))} /> : null}
      </ScrollView>
      <View style={{ padding: 20, paddingBottom: insets.bottom + 16, borderTopWidth: 1, borderTopColor: colors.line2 }}>
        <Button
          label={t.app.filters.applyShort}
          variant="navy"
          onPress={() => {
            filterStore.set(f);
            router.back();
          }}
        />
      </View>
    </View>
  );
}
