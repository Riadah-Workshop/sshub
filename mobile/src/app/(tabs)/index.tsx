import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FlagRibbon, HeroArcs, Logo } from "@/components/brand";
import { ProjectCard } from "@/components/project";
import { EmptyState, ErrorState, Screen, Skeleton } from "@/components/states";
import { Button, Card, LinkText, Notice, SectionTitle, Text } from "@/components/ui";
import { useLegalQueue } from "@/lib/advisor";
import { useAuth } from "@/lib/auth";
import { fmt } from "@/lib/constants";
import { useI18n } from "@/lib/i18n";
import { useAdmin, useDashboard, useProjects } from "@/lib/queries";
import { colors, radius } from "@/lib/theme";

function Hero() {
  const { t } = useI18n();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: colors.navy, paddingTop: insets.top + 14, paddingHorizontal: 20, paddingBottom: 30, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, overflow: "hidden" }}>
      <HeroArcs height={200} />
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Logo width={96} light />
        {user ? (
          <View style={{ backgroundColor: "rgba(183,226,54,0.16)", borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 }}>
            <Text weight="medium" size={12} color={colors.lime}>
              {t.labels.role[user.role]}
            </Text>
          </View>
        ) : null}
      </View>
      <View style={{ marginTop: 26, gap: 8 }}>
        <Text weight="medium" size={15} color={colors.onNavy}>
          {user ? fmt(t.app.home.greeting, { name: user.username }) : t.app.home.guest}
        </Text>
        <Text weight="bold" size={26} color={colors.white} accessibilityRole="header" style={{ lineHeight: 36 }}>
          {t.home.heroTitle}
        </Text>
      </View>
    </View>
  );
}

// What each account should act on first.
function RoleCards() {
  const { t } = useI18n();
  const { user } = useAuth();
  const dash = useDashboard();
  const legal = useLegalQueue();
  const admin = useAdmin();
  if (!user) {
    return (
      <View style={{ flexDirection: "row", gap: 12 }}>
        <Button label={t.app.welcome.register} style={{ flex: 1 }} onPress={() => router.push("/register")} />
        <Button label={t.app.welcome.login} variant="outline" style={{ flex: 1 }} onPress={() => router.push("/login")} />
      </View>
    );
  }
  const cards = [];
  if (user.role === "LAWYER" && legal.data?.reviews.length) {
    cards.push(
      <Card key="l" style={{ gap: 10 }}>
        <Text weight="bold" size={17}>
          {t.advisor.lawyer.queue}
        </Text>
        {legal.data.reviews.map((v) => (
          <Pressable
            key={v.id}
            accessibilityRole="button"
            disabled={v.status === "DECLINED"}
            onPress={() => router.push({ pathname: "/advisor/report/[id]", params: { id: v.reportId } })}
            style={{ paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.line2, gap: 2 }}
          >
            <Text weight="semibold">{v.project.title}</Text>
            <Text size={13} color={colors.slate}>
              {fmt(t.advisor.lawyer.from, { owner: v.owner })} · {t.advisor.legal.status[v.status]}
            </Text>
          </Pressable>
        ))}
      </Card>,
    );
  }
  if (user.status === "PENDING_APPROVAL") cards.push(<Notice key="p" tone="warn">{t.app.home.professionalPending}</Notice>);
  if (user.role === "INVESTOR" && user.verificationLevel < 1) cards.push(<Notice key="v">{t.app.home.completeProfile}</Notice>);
  if (user.role === "OWNER") {
    const q = dash.data?.pendingQuestions.length ?? 0;
    if (q) cards.push(<Notice key="q" tone="warn" action={<LinkText label={t.app.manage.answer} onPress={() => router.push("/manage")} />}>{fmt(t.app.home.pendingQuestions, { count: q })}</Notice>);
    cards.push(
      <Card key="o" style={{ backgroundColor: colors.limeTint, borderColor: "#DCEBB2", gap: 10 }}>
        <Text weight="bold" size={17}>
          {t.app.home.ownerCta}
        </Text>
        <Text size={14} color={colors.slate2}>
          {t.app.home.ownerCtaText}
        </Text>
        <Button label={t.app.home.newProject} variant="navy" small style={{ alignSelf: "flex-start" }} onPress={() => router.push("/new-project")} />
      </Card>,
    );
  }
  if (user.role === "ADMIN" && admin.data) {
    const n = admin.data.stats.pendingReview + admin.data.professionals.length;
    cards.push(
      <Card key="a" onPress={() => router.push("/manage")} style={{ backgroundColor: colors.navyDeep, borderColor: colors.navyDeep, gap: 6 }}>
        <Text weight="bold" size={30} color={colors.lime}>
          {n}
        </Text>
        <Text color={colors.white}>{fmt(t.app.home.adminQueue, { count: admin.data.stats.pendingReview })}</Text>
      </Card>,
    );
  }
  return cards.length ? <View style={{ gap: 12 }}>{cards}</View> : null;
}

export default function Home() {
  const { t } = useI18n();
  const { user } = useAuth();
  const isInvestor = user?.role === "INVESTOR";
  const matched = useProjects(isInvestor ? { sort: "match" } : {});
  const latest = useProjects({});
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([matched.refetch(), latest.refetch()]);
    setRefreshing(false);
  };

  return (
    <>
      <StatusBar style="light" />
      <Screen header={<Hero />} onRefresh={refresh} refreshing={refreshing} contentInsetAdjustmentBehavior="never">
        <RoleCards />

        {isInvestor && (
          <>
            <SectionTitle>{t.app.home.forYou}</SectionTitle>
            {matched.isPending ? (
              <Skeleton count={1} height={220} />
            ) : matched.data?.projects.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 12, paddingBottom: 8 }}>
                {matched.data.projects.slice(0, 6).map((p) => (
                  <ProjectCard key={p.id} p={p} compact />
                ))}
              </ScrollView>
            ) : null}
          </>
        )}

        <SectionTitle action={<LinkText label={t.app.home.seeAll} onPress={() => router.push("/projects")} />}>{t.app.home.newest}</SectionTitle>
        {latest.isPending ? (
          <Skeleton />
        ) : latest.isError ? (
          <ErrorState error={latest.error} onRetry={() => latest.refetch()} />
        ) : latest.data.projects.length ? (
          latest.data.projects.slice(0, 5).map((p) => <ProjectCard key={p.id} p={p} />)
        ) : (
          <EmptyState text={t.projects.empty} />
        )}

        <SectionTitle>{t.home.howTitle}</SectionTitle>
        <View style={{ gap: 10 }}>
          {t.home.steps.map((s, i) => (
            <View key={s.title} style={{ flexDirection: "row", gap: 14, alignItems: "flex-start" }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors.navy, alignItems: "center", justifyContent: "center" }}>
                <Text weight="bold" size={14} color={colors.lime}>
                  {i + 1}
                </Text>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text weight="semibold">{s.title}</Text>
                <Text size={14} color={colors.slate}>
                  {s.text}
                </Text>
              </View>
            </View>
          ))}
        </View>
        <Text size={12} color={colors.slate} style={{ marginTop: 10 }}>
          {t.footer.disclaimer}
        </Text>
        <FlagRibbon />
      </Screen>
    </>
  );
}
