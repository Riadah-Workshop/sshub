import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, View } from "react-native";
import { ErrorState, Screen, Skeleton } from "@/components/states";
import { useToast } from "@/components/toast";
import { Button, ChipGroup, Field, Text, tap } from "@/components/ui";
import { EMPTY_INTAKE, useAdvisorHub, type Intake } from "@/lib/advisor";
import { api } from "@/lib/api";
import { errorText } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { useAction } from "@/lib/queries";
import { colors } from "@/lib/theme";

const MONEY = ["landBuildingsValue", "machineryValue", "inventoryValue", "receivables", "cash", "debts"] as const;
const OPS = ["monthlyRevenue", "monthlyCosts", "bestMonthlyRevenue"] as const;
const SECTIONS = ["sectionSituation", "sectionAssets", "sectionOperations", "sectionPartner"] as const;

export default function AdvisorQuestions() {
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  const q = useAdvisorHub(projectId);
  if (q.isPending)
    return (
      <Screen padTop={false}>
        <Skeleton count={4} height={80} />
      </Screen>
    );
  if (q.isError)
    return (
      <Screen padTop={false}>
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      </Screen>
    );
  return <Form projectId={projectId} initial={q.data.intake ?? EMPTY_INTAKE} />;
}

function Form({ projectId, initial }: { projectId: string; initial: Intake }) {
  const { t } = useI18n();
  const f = t.advisor.form;
  const toast = useToast();
  const [v, setV] = useState<Intake>(initial);
  const [step, setStep] = useState(0);
  const save = useAction((body: Intake) => api<{ complete: boolean }>(`/projects/${projectId}/advisor/intake`, { method: "POST", body }));
  const set = <K extends keyof Intake>(k: K, val: Intake[K]) => setV((p) => ({ ...p, [k]: val }));
  const num = (k: (typeof MONEY)[number] | (typeof OPS)[number] | "capacityUtilization") => (
    <Field
      key={k}
      label={f[k]}
      value={v[k] ? String(v[k]) : ""}
      placeholder="0"
      keyboardType="number-pad"
      onChangeText={(x) => set(k, Math.min(k === "capacityUtilization" ? 100 : 1e9, Number(x.replace(/[^0-9]/g, "")) || 0))}
      style={{ textAlign: "left", writingDirection: "ltr" }}
    />
  );
  const choice = <K extends "machineryCondition" | "partnerRole" | "keepControl" | "horizonYears">(k: K, label: string, options: Record<Intake[K], string>) => (
    <ChipGroup
      label={label}
      options={(Object.keys(options) as Intake[K][]).map((o) => ({ value: o, label: options[o] }))}
      value={v[k]}
      onChange={(x) => set(k, x as Intake[K])}
    />
  );

  const submit = () =>
    save.mutate(v, {
      onSuccess: () => {
        tap("success");
        toast(f.saved);
        router.back();
      },
      onError: (e) => toast(errorText(t, e), "error"),
    });

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen padTop={false}>
        <View style={{ gap: 10, paddingTop: 12 }}>
          <View style={{ flexDirection: "row", gap: 6 }}>
            {SECTIONS.map((s, i) => (
              <View key={s} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: i <= step ? colors.navy : colors.line }} />
            ))}
          </View>
          <Text weight="bold" size={22} accessibilityRole="header">
            {f[SECTIONS[step]]}
          </Text>
        </View>

        {step === 0 && (
          <>
            <Field label={f.situation} hint={f.situationHint} value={v.situation} onChangeText={(x) => set("situation", x)} multiline maxLength={3000} />
            <Field label={f.goal} hint={f.goalHint} value={v.goal} onChangeText={(x) => set("goal", x)} multiline maxLength={1500} />
            <Field label={f.products} value={v.products} onChangeText={(x) => set("products", x)} multiline maxLength={1500} style={{ minHeight: 70 }} />
            <Field label={f.customers} value={v.customers} onChangeText={(x) => set("customers", x)} multiline maxLength={1500} style={{ minHeight: 70 }} />
            <Field label={f.knownCompetitors} value={v.knownCompetitors} onChangeText={(x) => set("knownCompetitors", x)} multiline maxLength={1500} style={{ minHeight: 70 }} />
          </>
        )}
        {step === 1 && (
          <>
            <Text size={13} color={colors.slate}>
              {f.usd}
            </Text>
            {MONEY.map(num)}
            {choice("machineryCondition", f.machineryCondition, f.conditions)}
            <Field label={f.debtsDetail} value={v.debtsDetail} onChangeText={(x) => set("debtsDetail", x)} multiline maxLength={1500} style={{ minHeight: 70 }} />
          </>
        )}
        {step === 2 && (
          <>
            <Text size={13} color={colors.slate}>
              {f.usd}
            </Text>
            {OPS.map(num)}
            {num("capacityUtilization")}
          </>
        )}
        {step === 3 && (
          <>
            {choice("partnerRole", f.partnerRole, f.partnerRoles)}
            {choice("keepControl", f.keepControl, f.keepControlOptions)}
            {choice("horizonYears", f.horizonYears, f.horizons)}
            <Field label={f.extra} optional value={v.extra} onChangeText={(x) => set("extra", x)} multiline maxLength={2000} style={{ minHeight: 70 }} />
          </>
        )}

        <View style={{ flexDirection: "row", gap: 12, marginTop: 8 }}>
          {step > 0 ? <Button label={t.auth.back} variant="outline" style={{ flex: 1 }} onPress={() => setStep(step - 1)} /> : null}
          {step < 3 ? (
            <Button label={t.auth.next} variant="navy" style={{ flex: 2 }} onPress={() => setStep(step + 1)} />
          ) : (
            <Button label={f.save} loading={save.isPending} style={{ flex: 2 }} onPress={submit} />
          )}
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
