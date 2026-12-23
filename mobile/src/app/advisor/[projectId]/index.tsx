import { router, Stack, useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { ErrorState, Screen, Skeleton } from "@/components/states";
import { useToast } from "@/components/toast";
import { Button, Card, Check, LinkText, Notice, SectionTitle, Text, tap } from "@/components/ui";
import { useAdvisorHub } from "@/lib/advisor";
import { api, SITE_URL } from "@/lib/api";
import { fmt, usd } from "@/lib/constants";
import { errorText } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { useAction } from "@/lib/queries";
import { colors, radius } from "@/lib/theme";

// The owner's advisor: questions, first estimate, writing the report, then the report itself.
export default function AdvisorHub() {
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  const { t, lang } = useI18n();
  const a = t.advisor;
  const toast = useToast();
  const q = useAdvisorHub(projectId);
  // Asked once: the owner agrees before anything is sent to the AI provider (App Store guideline 5.1.2(i)).
  const [agreed, setAgreed] = useState(false);
  const generate = useAction(() => api<{ id: string }>(`/projects/${projectId}/advisor/reports`, { method: "POST", body: { locale: lang, aiConsent: agreed } }));

  if (q.isPending)
    return (
      <Screen padTop={false}>
        <Skeleton count={3} height={120} />
      </Screen>
    );
  if (q.isError)
    return (
      <Screen padTop={false}>
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      </Screen>
    );

  const d = q.data;
  const latest = d.latest;
  const step = latest?.status === "READY" ? (latest.planStart ? 3 : 2) : 1;
  const pv = d.preview;

  return (
    <Screen padTop={false} onRefresh={() => q.refetch()} refreshing={q.isRefetching}>
      <Stack.Screen options={{ title: a.title }} />
      <View style={{ gap: 6, paddingTop: 8 }}>
        <Text size={13} color={colors.slate}>
          {d.project.title}
        </Text>
        <Text color={colors.slate2}>{a.intro}</Text>
      </View>

      <View style={{ flexDirection: "row", gap: 6 }} accessibilityRole="progressbar" accessibilityValue={{ min: 1, max: 3, now: step }}>
        {[a.stepQuestions, a.stepReport, a.stepPlan].map((s, i) => (
          <View key={s} style={{ flex: 1, gap: 6 }}>
            <View style={{ height: 5, borderRadius: 3, backgroundColor: step > i ? colors.navy : colors.line }} />
            <Text size={12} weight={step === i + 1 ? "semibold" : "regular"} color={step > i ? colors.navy : colors.slate}>
              {s}
            </Text>
          </View>
        ))}
      </View>

      {!d.configured && <Notice tone="warn">{a.off}</Notice>}

      <Card onPress={() => router.push({ pathname: "/advisor/[projectId]/questions", params: { projectId } })} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: d.complete ? colors.okTint : colors.mist, alignItems: "center", justifyContent: "center" }}>
          <Text weight="bold" color={d.complete ? colors.ok : colors.navy}>
            {d.complete ? "✓" : "1"}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text weight="bold" size={16}>
            {a.stepQuestions}
          </Text>
          <Text size={13} color={colors.slate}>
            {d.complete ? a.form.saved : t.auth.errors.advisorIncomplete}
          </Text>
        </View>
        <Text color={colors.slate}>›</Text>
      </Card>

      {pv?.valuation.method === "missing" && <Notice>{a.methods.missing}</Notice>}
      {pv && pv.valuation.method !== "idea" && pv.valuation.method !== "missing" && (
        <Card style={{ gap: 12 }}>
          <Text weight="bold" size={16}>
            {a.preview.title}
          </Text>
          <View style={{ gap: 2 }}>
            <Text size={13} color={colors.slate}>
              {a.preview.value}
            </Text>
            <Text weight="bold" size={22} color={colors.navy}>
              {usd(pv.valuation.low)} – {usd(pv.valuation.high)}
            </Text>
          </View>
          <View style={{ flexDirection: "row", gap: 16 }}>
            {pv.partnerShare && (
              <View style={{ flex: 1, gap: 2 }}>
                <Text size={13} color={colors.slate}>
                  {fmt(a.preview.share, { capital: usd(pv.capital) })}
                </Text>
                <Text weight="bold" size={18} color={colors.navy}>
                  {pv.partnerShare.low}% – {pv.partnerShare.high}%
                </Text>
              </View>
            )}
            <View style={{ flex: 1, gap: 2 }}>
              <Text size={13} color={colors.slate}>
                {a.preview.monthlyProfit}
              </Text>
              <Text weight="bold" size={18} color={pv.monthlyProfit >= 0 ? colors.ok : colors.danger}>
                {usd(pv.monthlyProfit)}
              </Text>
            </View>
          </View>
          <Text size={12} color={colors.slate}>
            {a.preview.note}
          </Text>
        </Card>
      )}

      {d.configured && !d.aiConsent && latest?.status !== "GENERATING" && (
        <Card style={{ gap: 8, backgroundColor: colors.mist, borderColor: colors.mist }}>
          <Text size={13} color={colors.slate2}>
            {a.aiNotice}
          </Text>
          <LinkText label={t.footer.privacy} onPress={() => WebBrowser.openBrowserAsync(`${SITE_URL}/${lang}/privacy`)} />
          <Check label={a.aiConsent} value={agreed} onChange={setAgreed} />
        </Card>
      )}

      {d.configured && latest?.status !== "GENERATING" && (
        <Button
          label={latest ? a.regenerate : a.generate}
          disabled={!d.complete || (!d.aiConsent && !agreed)}
          loading={generate.isPending}
          onPress={() =>
            generate.mutate(undefined, {
              onSuccess: () => tap("success"),
              onError: (e) => toast(errorText(t, e), "error"),
            })
          }
        />
      )}

      {latest?.status === "GENERATING" && (
        <View accessibilityRole="alert" style={{ flexDirection: "row", gap: 12, alignItems: "center", backgroundColor: colors.mist, borderRadius: radius.md, padding: 16 }}>
          <ActivityIndicator color={colors.navy} />
          <Text color={colors.navy} style={{ flex: 1 }}>
            {a.generating}
          </Text>
        </View>
      )}
      {latest?.status === "FAILED" && (
        <Notice tone="danger">
          {a.failed}
          {latest.error ? `\n${fmt(a.failedDetail, { reason: latest.error })}` : ""}
        </Notice>
      )}

      {latest?.status === "READY" && latest.content && (
        <Card onPress={() => router.push({ pathname: "/advisor/report/[id]", params: { id: latest.id } })} style={{ backgroundColor: colors.navy, borderColor: colors.navy, gap: 12 }}>
          <View style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
            <View style={{ width: 64, height: 64, borderRadius: 32, borderWidth: 4, borderColor: colors.lime, alignItems: "center", justifyContent: "center" }}>
              <Text weight="bold" size={22} color={colors.lime}>
                {latest.content.health.score}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text size={12} color={colors.onNavy}>
                {a.health}
              </Text>
              <Text weight="bold" size={18} color={colors.white}>
                {latest.content.health.label}
              </Text>
            </View>
          </View>
          <Text size={14} color={colors.onNavy} numberOfLines={4}>
            {latest.content.summary}
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            <Pill label={a.forms[latest.content.partnership.recommendedForm]} />
            <Pill label={`${latest.content.partnership.partnerShareLow}%–${latest.content.partnership.partnerShareHigh}%`} />
            <Pill label={a.verdicts[latest.content.feasibility.verdict]} />
          </View>
          <Text weight="semibold" color={colors.lime}>
            {a.view} ›
          </Text>
        </Card>
      )}

      {d.reports.length > 1 && (
        <>
          <SectionTitle>{a.history}</SectionTitle>
          {d.reports.slice(1).map((r) => (
            <Card key={r.id} onPress={r.status === "READY" ? () => router.push({ pathname: "/advisor/report/[id]", params: { id: r.id } }) : undefined} style={{ flexDirection: "row", gap: 10 }}>
              <Text style={{ flex: 1 }}>{new Date(r.createdAt).toLocaleDateString(lang)}</Text>
              <Text size={13} color={r.status === "READY" ? colors.ok : colors.slate}>
                {r.status === "READY" ? a.ready : a.failed.split(".")[0]}
              </Text>
            </Card>
          ))}
        </>
      )}
      <Text size={12} color={colors.slate}>
        {a.disclaimer}
      </Text>
    </Screen>
  );
}

function Pill({ label }: { label: string }) {
  return (
    <View style={{ backgroundColor: "rgba(255,255,255,0.12)", borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 }}>
      <Text weight="semibold" size={12} color={colors.lime}>
        {label}
      </Text>
    </View>
  );
}
