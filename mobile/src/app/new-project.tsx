import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, View } from "react-native";
import { Screen } from "@/components/states";
import { useToast } from "@/components/toast";
import { Button, Card, Check, ChipGroup, Field, Notice, Text, tap } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { DEAL_FORMS, fmt, GOVERNORATES, PARTNER_TYPES, SECTORS, STAGES, usd } from "@/lib/constants";
import { useI18n } from "@/lib/i18n";
import { useAction } from "@/lib/queries";
import { colors } from "@/lib/theme";

type Milestone = { title: string; amount: string; condition: string };
const SECTIONS = ["basics", "money", "risks", "milestones"] as const;

export default function NewProject() {
  const { t } = useI18n();
  const toast = useToast();
  const N = t.newProject;
  const L = t.labels;
  const [step, setStep] = useState(0);
  const [f, setF] = useState<Record<string, string>>({});
  const [licensed, setLicensed] = useState(false);
  const [ms, setMs] = useState<Milestone[]>([{ title: "", amount: "", condition: "" }]);
  const [error, setError] = useState<string | null>(null);
  const submit = useAction((body: Record<string, unknown>) => api<{ id: string }>("/projects", { method: "POST", body }));

  const v = (k: string) => f[k] ?? "";
  const set = (k: string) => (val: string | string[]) => setF((p) => ({ ...p, [k]: val as string }));
  const opts = <K extends string>(keys: readonly K[], labels: Record<K, string>) => keys.map((k) => ({ value: k, label: labels[k] }));
  const capital = Number(v("capitalRequired")) || 0;
  const msSum = ms.reduce((s, m) => s + (Number(m.amount) || 0), 0);

  const check = () => {
    const need: Record<number, string[]> = {
      0: ["title", "summary", "description", "sector", "governorate", "stage"],
      1: ["capitalRequired", "partnerType", "dealForm", "offerText"],
      2: ["risksText"],
      3: [],
    };
    if (need[step].some((k) => !v(k).trim())) return t.auth.errors.required;
    if (step === 2 && v("stage") === "STRUGGLING" && !v("debtsDisclosure").trim()) return N.errors.debts;
    const used = ms.filter((m) => m.title || m.amount || m.condition);
    if (step === 3 && used.length && msSum !== capital) return N.errors.milestonesSum;
    return null;
  };

  const next = () => {
    const problem = check();
    if (problem) {
      tap("warning");
      return setError(problem);
    }
    setError(null);
    if (step < 3) return setStep(step + 1);
    submit.mutate(
      { ...f, licensed, milestones: ms },
      {
        onSuccess: (r) => {
          tap("success");
          toast(t.app.newProject.submitted);
          router.replace(`/project/${r.id}`);
        },
        onError: (e) => {
          const code = e instanceof ApiError ? e.code : "generic";
          setError(code === "milestonesSum" ? N.errors.milestonesSum : code === "debts" ? N.errors.debts : code === "offline" ? t.app.common.offline : ((t.auth.errors as Record<string, string>)[code] ?? t.auth.errors.generic));
        },
      },
    );
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen padTop={false}>
        <View style={{ gap: 10, paddingTop: 12 }}>
          <View style={{ flexDirection: "row", gap: 6 }}>
            {SECTIONS.map((s, i) => (
              <View key={s} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: i <= step ? colors.lime : colors.line }} />
            ))}
          </View>
          <Text weight="bold" size={22} accessibilityRole="header">
            {t.app.newProject[SECTIONS[step]]}
          </Text>
          <Text size={13} color={colors.slate}>
            {fmt(t.app.newProject.step, { n: step + 1, total: 4 })}
          </Text>
        </View>
        {step === 0 ? <Notice>{N.intro}</Notice> : null}
        {error ? <Notice tone="danger">{error}</Notice> : null}

        {step === 0 && (
          <>
            <Field label={N.name} value={v("title")} onChangeText={set("title")} />
            <Field label={N.summary} value={v("summary")} onChangeText={set("summary")} />
            <Field label={N.description} value={v("description")} onChangeText={set("description")} multiline />
            <ChipGroup label={N.sector} options={opts(SECTORS, L.sector)} value={v("sector")} onChange={set("sector")} />
            <ChipGroup label={N.governorate} options={opts(GOVERNORATES, L.governorate)} value={v("governorate")} onChange={set("governorate")} />
            <Field label={N.city} optional value={v("city")} onChangeText={set("city")} />
            <ChipGroup label={N.stage} options={opts(STAGES, L.stage)} value={v("stage")} onChange={set("stage")} />
            <View style={{ flexDirection: "row", gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Field label={N.founded} optional value={v("foundedYear")} onChangeText={set("foundedYear")} keyboardType="number-pad" />
              </View>
              <View style={{ flex: 1 }}>
                <Field label={N.employees} optional value={v("employees")} onChangeText={set("employees")} keyboardType="number-pad" />
              </View>
            </View>
            <ChipGroup label={N.premises} options={opts(["owned", "rented", "none"] as const, t.project.premisesValue)} value={v("premises")} onChange={set("premises")} />
            <Check label={N.licensed} value={licensed} onChange={setLicensed} />
          </>
        )}

        {step === 1 && (
          <>
            <Field label={N.capital} value={v("capitalRequired")} onChangeText={(x) => set("capitalRequired")(x.replace(/[^0-9]/g, ""))} keyboardType="number-pad" hint={capital ? usd(capital) : undefined} />
            <ChipGroup label={N.partnerType} options={opts(PARTNER_TYPES, L.partner)} value={v("partnerType")} onChange={set("partnerType")} />
            <ChipGroup label={N.dealForm} options={opts(DEAL_FORMS, L.deal)} value={v("dealForm")} onChange={set("dealForm")} />
            <Field label={N.offer} value={v("offerText")} onChangeText={set("offerText")} multiline />
            <Field label={N.exit} optional value={v("exitPlan")} onChangeText={set("exitPlan")} multiline />
          </>
        )}

        {step === 2 && (
          <>
            <Field label={N.risks} value={v("risksText")} onChangeText={set("risksText")} multiline />
            <Field label={N.debts} optional={v("stage") !== "STRUGGLING"} value={v("debtsDisclosure")} onChangeText={set("debtsDisclosure")} multiline />
          </>
        )}

        {step === 3 && (
          <>
            <Text size={14} color={colors.slate}>
              {N.milestonesHint}
            </Text>
            {ms.map((m, i) => (
              <Card key={i} style={{ gap: 10 }}>
                <Text weight="bold" color={colors.navy}>
                  {i + 1}
                </Text>
                <Field label={N.milestoneTitle} value={m.title} onChangeText={(x) => setMs(ms.map((o, j) => (j === i ? { ...o, title: x } : o)))} />
                <Field label={N.milestoneAmount} value={m.amount} keyboardType="number-pad" onChangeText={(x) => setMs(ms.map((o, j) => (j === i ? { ...o, amount: x.replace(/[^0-9]/g, "") } : o)))} />
                <Field label={N.milestoneCondition} value={m.condition} onChangeText={(x) => setMs(ms.map((o, j) => (j === i ? { ...o, condition: x } : o)))} />
              </Card>
            ))}
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text weight="semibold" color={msSum === capital ? colors.ok : colors.warn}>
                {usd(msSum)} / {usd(capital)}
              </Text>
              {ms.length < 3 ? <Button label="+" small variant="outline" accessibilityLabel={N.milestonesTitle} onPress={() => setMs([...ms, { title: "", amount: "", condition: "" }])} /> : null}
            </View>
          </>
        )}

        <View style={{ flexDirection: "row", gap: 12, marginTop: 8 }}>
          {step > 0 ? <Button label={t.auth.back} variant="outline" style={{ flex: 1 }} onPress={() => (setError(null), setStep(step - 1))} /> : null}
          <Button label={step === 3 ? N.submit : t.auth.next} variant={step === 3 ? "lime" : "navy"} loading={submit.isPending} style={{ flex: 2 }} onPress={next} />
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
