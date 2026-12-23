import { router, Stack, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, Share, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FlagRibbon } from "@/components/brand";
import { ContentMenu } from "@/components/content-menu";
import { Badges, InterestBar, MatchPill, StageTag } from "@/components/project";
import { ErrorState, Screen, Skeleton } from "@/components/states";
import { useToast } from "@/components/toast";
import { Button, Card, Chip, Field, Notice, Row, SectionTitle, Text, tap } from "@/components/ui";
import { api, ApiError, SITE_URL } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { fmt, INTEREST_AMOUNTS, usd } from "@/lib/constants";
import { useI18n } from "@/lib/i18n";
import { useAction, useProject } from "@/lib/queries";
import { colors, radius } from "@/lib/theme";

function errorText(e: unknown, t: ReturnType<typeof useI18n>["t"]) {
  const code = e instanceof ApiError ? e.code : "generic";
  if (code === "needsVerification") return t.project.needsVerification;
  if (code === "offline") return t.app.common.offline;
  return (t.auth.errors as Record<string, string>)[code] ?? t.auth.errors.generic;
}

export default function ProjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const q = useProject(id);

  const [amount, setAmount] = useState<number | null>(null);
  const [question, setQuestion] = useState("");
  const save = useAction(() => api<{ saved: boolean }>(`/projects/${id}/save`, { method: "POST" }));
  const interest = useAction((a: number) => api(`/projects/${id}/interest`, { method: "POST", body: { amount: a } }));
  const intro = useAction(() => api(`/projects/${id}/intro`, { method: "POST" }));
  const ask = useAction((body: string) => api(`/projects/${id}/questions`, { method: "POST", body: { body } }));

  if (q.isPending)
    return (
      <View style={{ flex: 1, backgroundColor: colors.paper, padding: 20, paddingTop: insets.top + 60 }}>
        <Skeleton count={3} height={140} />
      </View>
    );
  if (q.isError)
    return (
      <View style={{ flex: 1, backgroundColor: colors.paper, padding: 20, paddingTop: insets.top + 60 }}>
        <Stack.Screen options={{ headerTintColor: colors.navy }} />
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      </View>
    );

  const d = q.data;
  const p = d.project;
  const L = t.labels;
  const gov = L.governorate[p.governorate as keyof typeof L.governorate] ?? p.governorate;
  const isInvestor = user?.role === "INVESTOR";
  const chosen = amount ?? d.myInterest ?? null;

  const header = (
    <View style={{ backgroundColor: colors.navy, paddingTop: insets.top + 56, paddingHorizontal: 20, paddingBottom: 26, gap: 12, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 }}>
      <View style={{ flexDirection: "row", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <StageTag stage={p.stage} />
        <Text size={13} color={colors.onNavy}>
          {gov}
          {p.city ? ` · ${p.city}` : ""} · {L.sector[p.sector as keyof typeof L.sector] ?? p.sector}
        </Text>
      </View>
      <Text weight="bold" size={26} color={colors.white} accessibilityRole="header" style={{ lineHeight: 36 }}>
        {p.title}
      </Text>
      <Text size={15} color={colors.onNavy}>
        {p.summary}
      </Text>
      <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", marginTop: 6 }}>
        <View>
          <Text size={12} color={colors.onNavyMuted}>
            {t.project.capitalRequired}
          </Text>
          <Text weight="bold" size={28} color={colors.lime}>
            {usd(p.capitalRequired)}
          </Text>
        </View>
        {d.match != null ? <MatchPill score={d.match} onNavy /> : null}
      </View>
      <InterestBar pledged={d.pledged} capital={p.capitalRequired} onNavy />
      <Text size={12} color={colors.onNavyMuted}>
        {fmt(t.projects.interested, { count: d.investors })}
      </Text>
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <StatusBar style="light" />
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={{ flexDirection: "row", gap: 6 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.app.common.share}
                hitSlop={8}
                onPress={() => Share.share({ message: `${p.title}\n${SITE_URL}/${lang}/projects/${p.id}` })}
                style={{ width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.14)" }}
              >
                <Text size={17} color={colors.white}>
                  ⇪
                </Text>
              </Pressable>
              {user ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={d.saved ? t.projects.unsave : t.projects.save}
                  hitSlop={8}
                  onPress={() =>
                    save.mutate(undefined, {
                      onSuccess: (r) => {
                        tap("success");
                        toast(r.saved ? t.app.common.saved : t.app.common.removed);
                      },
                    })
                  }
                  style={{ width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center", backgroundColor: d.saved ? colors.lime : "rgba(255,255,255,0.14)" }}
                >
                  <Text size={18} color={d.saved ? colors.navyDeep : colors.white}>
                    {d.saved ? "★" : "☆"}
                  </Text>
                </Pressable>
              ) : null}
              {d.canReport ? <ContentMenu target={{ projectId: p.id }} onNavy onBlocked={() => router.back()} /> : null}
            </View>
          ),
        }}
      />
      <Screen header={header} contentInsetAdjustmentBehavior="never">
        {!d.visible ? <Notice tone="warn">{t.project.notPublished}</Notice> : null}
        {p.reviewNote && d.isOwner ? (
          <Notice tone="warn">
            {t.project.reviewNote}: {p.reviewNote}
          </Notice>
        ) : null}
        {d.isOwner ? (
          <Card onPress={() => router.push({ pathname: "/advisor/[projectId]", params: { projectId: p.id } })} style={{ backgroundColor: colors.navy, borderColor: colors.navy, gap: 6 }}>
            <Text weight="bold" size={16} color={colors.lime}>
              {t.advisor.open} ›
            </Text>
            <Text size={14} color={colors.onNavy}>
              {t.advisor.openHint}
            </Text>
          </Card>
        ) : null}
        <Badges badges={p.badges} />

        {/* Interest and introduction */}
        {d.visible && !d.isOwner && (
          <Card style={{ gap: 12 }}>
            <Text weight="bold" size={17}>
              {t.project.interestTitle}
            </Text>
            {!user ? (
              <>
                <Text color={colors.slate}>{t.project.loginToAct}</Text>
                <Button label={t.app.welcome.login} variant="navy" onPress={() => router.push("/login")} />
              </>
            ) : !isInvestor ? (
              <Text color={colors.slate}>{t.project.investorsOnly}</Text>
            ) : (
              <>
                {d.myInterest ? (
                  <Text weight="medium" color={colors.ok}>
                    {fmt(t.project.interestYours, { amount: usd(d.myInterest) })}
                  </Text>
                ) : null}
                <Text size={14} color={colors.slate2}>
                  {t.project.interestAmount}
                </Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                  {INTEREST_AMOUNTS.map((a) => (
                    <Chip key={a} label={usd(a)} tone="lime" selected={chosen === a} onPress={() => setAmount(a)} />
                  ))}
                </View>
                <Button
                  label={d.myInterest ? t.project.interestUpdate : t.project.interestButton}
                  variant="navy"
                  disabled={!chosen}
                  loading={interest.isPending}
                  onPress={() =>
                    chosen &&
                    interest.mutate(chosen, {
                      onSuccess: () => {
                        tap("success");
                        toast(t.app.common.saved);
                        setAmount(null);
                      },
                      onError: (e) => toast(errorText(e, t), "error"),
                    })
                  }
                />
                {d.introSent ? (
                  <Notice tone="ok">{t.project.introSent}</Notice>
                ) : (
                  <Button
                    label={t.project.introButton}
                    variant="outline"
                    loading={intro.isPending}
                    onPress={() =>
                      intro.mutate(undefined, {
                        onSuccess: () => {
                          tap("success");
                          toast(t.app.common.sent);
                        },
                        onError: (e) => toast(errorText(e, t), "error"),
                      })
                    }
                  />
                )}
                {user.verificationLevel < 1 ? <Notice>{t.project.needsVerification}</Notice> : null}
              </>
            )}
            <Text size={12} color={colors.slate}>
              {t.project.disclaimer}
            </Text>
          </Card>
        )}

        <Card style={{ paddingVertical: 6 }}>
          <Row label={t.project.partnerNeeded} value={L.partner[p.partnerType]} />
          <Row label={t.project.dealForm} value={L.deal[p.dealForm]} />
          <Row label={t.project.investmentLicense} value={p.investmentLicenseEligible == null ? t.project.underReview : p.investmentLicenseEligible ? t.project.yes : t.project.no} />
          {p.foundedYear ? <Row label={t.project.founded} value={String(p.foundedYear)} /> : null}
          {p.employees != null ? <Row label={t.project.employees} value={String(p.employees)} /> : null}
          <Row label={t.project.licensed} value={p.licensed ? t.project.yes : t.project.no} />
          {p.premises ? <Row label={t.project.premises} value={t.project.premisesValue[p.premises as keyof typeof t.project.premisesValue] ?? p.premises} /> : null}
        </Card>

        <SectionTitle>{t.project.about}</SectionTitle>
        <Text color={colors.slate2}>{p.description}</Text>

        <SectionTitle>{t.project.offer}</SectionTitle>
        <Text color={colors.slate2}>{p.offerText}</Text>
        {p.exitPlan ? (
          <>
            <SectionTitle>{t.project.exit}</SectionTitle>
            <Text color={colors.slate2}>{p.exitPlan}</Text>
          </>
        ) : null}

        {p.milestones.length ? (
          <>
            <SectionTitle>{t.project.milestones}</SectionTitle>
            <View style={{ gap: 0 }}>
              {p.milestones.map((m, i) => (
                <View key={m.id} style={{ flexDirection: "row", gap: 14 }}>
                  <View style={{ alignItems: "center" }}>
                    <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: colors.lime, alignItems: "center", justifyContent: "center" }}>
                      <Text weight="bold" size={13} color={colors.navyDeep}>
                        {m.order}
                      </Text>
                    </View>
                    {i < p.milestones.length - 1 ? <View style={{ width: 2, flex: 1, backgroundColor: colors.line, marginVertical: 2 }} /> : null}
                  </View>
                  <View style={{ flex: 1, paddingBottom: 18, gap: 2 }}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
                      <Text weight="semibold" style={{ flex: 1 }}>
                        {m.title}
                      </Text>
                      <Text weight="bold" color={colors.navy}>
                        {usd(m.amount)}
                      </Text>
                    </View>
                    <Text size={13} color={colors.slate}>
                      {m.condition}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
            <Text size={13} color={colors.slate}>
              {t.project.milestonesNote}
            </Text>
          </>
        ) : null}

        <SectionTitle>{t.project.risks}</SectionTitle>
        <View style={{ backgroundColor: colors.warnTint, borderRadius: radius.md, padding: 14 }}>
          <Text color={colors.warn}>{p.risksText}</Text>
        </View>
        {p.debtsDisclosure ? (
          <>
            <SectionTitle>{t.project.debts}</SectionTitle>
            <Text color={colors.slate2}>{p.debtsDisclosure}</Text>
          </>
        ) : null}

        {/* Questions and answers */}
        <SectionTitle>{t.project.qaTitle}</SectionTitle>
        <Text size={13} color={colors.slate}>
          {t.project.qaNote}
        </Text>
        {p.questions.length ? (
          p.questions.map((qq) => (
            <Card key={qq.id} style={{ gap: 8 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Text size={12} color={colors.slate} style={{ flex: 1 }}>
                  @{qq.asker.username} · {qq.asker.country}
                </Text>
                {user && user.username !== qq.asker.username ? <ContentMenu target={{ questionId: qq.id, username: qq.asker.username }} /> : null}
              </View>
              <Text weight="medium">{qq.body}</Text>
              {qq.answer ? (
                <View style={{ backgroundColor: colors.limeTint, borderRadius: radius.md, padding: 12, gap: 4 }}>
                  <Text weight="semibold" size={12} color={colors.limeInk}>
                    {t.project.ownerAnswer}
                  </Text>
                  <Text size={14}>{qq.answer}</Text>
                </View>
              ) : d.isOwner ? (
                <Button label={t.app.manage.answer} small style={{ alignSelf: "flex-start" }} onPress={() => router.push({ pathname: "/answer/[id]", params: { id: qq.id, q: qq.body } })} />
              ) : (
                <Text size={13} color={colors.slate}>
                  {t.project.awaiting}
                </Text>
              )}
            </Card>
          ))
        ) : (
          <Text color={colors.slate}>{t.project.qaEmpty}</Text>
        )}
        {user && d.visible && !d.isOwner ? (
          <View style={{ gap: 10 }}>
            <Field label={t.project.askLabel} value={question} onChangeText={setQuestion} multiline style={{ minHeight: 80 }} />
            <Button
              label={t.project.askButton}
              variant="outline"
              disabled={!question.trim()}
              loading={ask.isPending}
              onPress={() =>
                ask.mutate(question.trim(), {
                  onSuccess: () => {
                    tap("success");
                    setQuestion("");
                    toast(t.app.common.sent);
                  },
                  onError: (e) => toast(errorText(e, t), "error"),
                })
              }
            />
          </View>
        ) : null}
        <FlagRibbon />
      </Screen>
    </KeyboardAvoidingView>
  );
}
