import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import { StageTag } from "@/components/project";
import { SignInPrompt } from "@/components/sign-in-prompt";
import { EmptyState, ErrorState, PageHeader, Screen, Skeleton } from "@/components/states";
import { Card, LinkText, SectionTitle, Text } from "@/components/ui";
import { useSharedReports } from "@/lib/advisor";
import { useAuth } from "@/lib/auth";
import { usd } from "@/lib/constants";
import { useI18n } from "@/lib/i18n";
import { useDashboard } from "@/lib/queries";
import { colors } from "@/lib/theme";

export default function Saved() {
  const { t } = useI18n();
  const { user } = useAuth();
  const q = useDashboard();

  return (
    <>
      <StatusBar style="dark" />
      <Screen onRefresh={user ? () => q.refetch() : undefined} refreshing={q.isRefetching}>
        <PageHeader title={t.app.tabs.saved} />
        {!user ? (
          <SignInPrompt />
        ) : q.isPending ? (
          <Skeleton height={90} />
        ) : q.isError ? (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        ) : (
          <>
            {user.role === "INVESTOR" && <SharedReports />}
            {user.role === "INVESTOR" && (
              <>
                <SectionTitle>{t.dashboard.interests}</SectionTitle>
                {q.data.interests.length ? (
                  q.data.interests.map((i) => (
                    <Card key={i.id} onPress={() => router.push(`/project/${i.project.id}`)} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text weight="semibold" numberOfLines={1}>
                          {i.project.title}
                        </Text>
                        <Text size={13} color={colors.slate}>
                          {t.labels.status[i.project.status]}
                        </Text>
                      </View>
                      <Text weight="bold" color={colors.navy}>
                        {usd(i.amount)}
                      </Text>
                    </Card>
                  ))
                ) : (
                  <EmptyState text={t.dashboard.noInterests} />
                )}
                <SectionTitle>{t.dashboard.saved}</SectionTitle>
              </>
            )}
            {q.data.saved.length ? (
              q.data.saved.map((p) => (
                <Card key={p.id} onPress={() => router.push(`/project/${p.id}`)} style={{ gap: 8 }}>
                  <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
                    <StageTag stage={p.stage} />
                    <Text size={12} color={colors.slate}>
                      {t.labels.governorate[p.governorate as keyof typeof t.labels.governorate] ?? p.governorate}
                    </Text>
                  </View>
                  <Text weight="bold" size={16}>
                    {p.title}
                  </Text>
                  <Text weight="semibold" color={colors.navy}>
                    {usd(p.capitalRequired)}
                  </Text>
                </Card>
              ))
            ) : (
              <EmptyState text={t.dashboard.noSaved} action={<LinkText label={t.nav.projects} onPress={() => router.push("/projects")} />} />
            )}
          </>
        )}
      </Screen>
    </>
  );
}

function SharedReports() {
  const { t } = useI18n();
  const q = useSharedReports();
  const reports = q.data?.reports ?? [];
  if (!reports.length) return null;
  return (
    <>
      <SectionTitle>{t.advisor.investor.title}</SectionTitle>
      {reports.map((r) => (
        <Card key={r.reportId} onPress={() => router.push({ pathname: "/advisor/report/[id]", params: { id: r.reportId } })} style={{ gap: 4, borderColor: colors.limeDeep }}>
          <Text weight="bold" size={16}>
            {r.project.title}
          </Text>
          <Text size={13} color={colors.slate}>
            {t.advisor.title} ›
          </Text>
        </Card>
      ))}
    </>
  );
}
