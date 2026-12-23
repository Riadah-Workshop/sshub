import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { Switch, View } from "react-native";
import { StageTag } from "@/components/project";
import { EmptyState, ErrorState, PageHeader, Screen, Skeleton } from "@/components/states";
import { useToast } from "@/components/toast";
import { Button, Card, Field, LinkText, Notice, SectionTitle, Text, tap } from "@/components/ui";
import { api, type ProjectStatus } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { fmt, usd } from "@/lib/constants";
import { useI18n } from "@/lib/i18n";
import { useAction, useAdmin, useDashboard } from "@/lib/queries";
import { colors, radius } from "@/lib/theme";

const STATUS_TONE: Partial<Record<ProjectStatus, { bg: string; fg: string }>> = {
  PENDING_REVIEW: { bg: colors.warnTint, fg: colors.warn },
  CHANGES_REQUESTED: { bg: colors.warnTint, fg: colors.warn },
  PUBLISHED: { bg: colors.okTint, fg: colors.ok },
  REJECTED: { bg: colors.dangerTint, fg: colors.danger },
};

function StatusPill({ status }: { status: ProjectStatus }) {
  const { t } = useI18n();
  const tone = STATUS_TONE[status] ?? { bg: colors.mist, fg: colors.navy };
  return (
    <View style={{ backgroundColor: tone.bg, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3, alignSelf: "flex-start" }}>
      <Text weight="semibold" size={12} color={tone.fg}>
        {t.labels.status[status]}
      </Text>
    </View>
  );
}

// ---------- Project owner ----------

function OwnerView() {
  const { t } = useI18n();
  const q = useDashboard();
  if (q.isPending) return <Skeleton height={100} />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const d = q.data;
  return (
    <>
      <Button label={t.dashboard.newProject} variant="navy" onPress={() => router.push("/new-project")} />
      <SectionTitle>{t.app.manage.questions}</SectionTitle>
      {d.pendingQuestions.length ? (
        d.pendingQuestions.map((qq) => (
          <Card key={qq.id} style={{ gap: 8 }}>
            <Text size={12} color={colors.slate}>
              {qq.project.title}
            </Text>
            <Text weight="medium">{qq.body}</Text>
            <Button label={t.app.manage.answer} small variant="lime" style={{ alignSelf: "flex-start" }} onPress={() => router.push({ pathname: "/answer/[id]", params: { id: qq.id, q: qq.body } })} />
          </Card>
        ))
      ) : (
        <EmptyState text={t.dashboard.noQuestions} />
      )}
      <SectionTitle>{t.dashboard.myProjects}</SectionTitle>
      {d.myProjects.length ? (
        d.myProjects.map((p) => (
          <Card key={p.id} onPress={() => router.push(`/project/${p.id}`)} style={{ gap: 8 }}>
            <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
              <StatusPill status={p.status} />
              <StageTag stage={p.stage} />
            </View>
            <Text weight="bold" size={16}>
              {p.title}
            </Text>
            <Text weight="semibold" color={colors.navy}>
              {usd(p.capitalRequired)}
            </Text>
            {p.reviewNote ? (
              <Notice tone="warn">
                {t.project.reviewNote}: {p.reviewNote}
              </Notice>
            ) : null}
            <Button label={t.advisor.open} small variant="lime" style={{ alignSelf: "flex-start" }} onPress={() => router.push({ pathname: "/advisor/[projectId]", params: { projectId: p.id } })} />
          </Card>
        ))
      ) : (
        <EmptyState text={t.dashboard.noProjects} />
      )}
    </>
  );
}

// ---------- Administrator ----------

function ReviewCard({ p }: { p: NonNullable<ReturnType<typeof useAdmin>["data"]>["queue"][number] }) {
  const { t } = useI18n();
  const toast = useToast();
  const [note, setNote] = useState("");
  const review = useAction((decision: string) => api(`/admin/projects/${p.id}/review`, { method: "POST", body: { decision, note } }));
  const decide = (decision: "approve" | "changes" | "reject") =>
    review.mutate(decision, {
      onSuccess: () => {
        tap("success");
        toast(t.app.manage.decisionDone);
      },
      onError: () => toast(t.auth.errors.generic, "error"),
    });
  return (
    <Card style={{ gap: 10 }}>
      <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
        <StageTag stage={p.stage} />
        <Text size={12} color={colors.slate}>
          {t.labels.governorate[p.governorate as keyof typeof t.labels.governorate] ?? p.governorate} · @{p.owner.username}
        </Text>
      </View>
      <Text weight="bold" size={16}>
        {p.title}
      </Text>
      <Text size={14} color={colors.slate} numberOfLines={3}>
        {p.summary}
      </Text>
      <Text weight="semibold" color={colors.navy}>
        {usd(p.capitalRequired)}
      </Text>
      <LinkText label={t.projects.details} onPress={() => router.push(`/project/${p.id}`)} />
      <Field label={t.admin.note} optional value={note} onChangeText={setNote} multiline style={{ minHeight: 70 }} />
      <Button label={t.admin.approve} small variant="navy" loading={review.isPending && review.variables === "approve"} onPress={() => decide("approve")} />
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Button label={t.admin.requestChanges} small variant="outline" style={{ flex: 1 }} onPress={() => decide("changes")} />
        <Button label={t.admin.reject} small variant="danger" style={{ flex: 1 }} onPress={() => decide("reject")} />
      </View>
    </Card>
  );
}

function AdminView() {
  const { t } = useI18n();
  const toast = useToast();
  const q = useAdmin();
  const approve = useAction((id: string) => api(`/admin/users/${id}/approve`, { method: "POST" }));
  const toggle = useAction((key: string) => api(`/admin/settings/${key}`, { method: "POST" }));
  const resolve = useAction((v: { id: string; decision: "dismiss" | "remove" }) => api(`/admin/reports/${v.id}`, { method: "POST", body: { decision: v.decision } }));
  const settle = (id: string, decision: "dismiss" | "remove") =>
    resolve.mutate(
      { id, decision },
      {
        onSuccess: () => {
          tap("success");
          toast(t.admin.reportDone);
        },
        onError: () => toast(t.auth.errors.generic, "error"),
      },
    );
  if (q.isPending) return <Skeleton height={100} />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const d = q.data;
  const stats = [
    [t.admin.pendingReview, d.stats.pendingReview],
    [t.admin.published, d.stats.published],
    [t.admin.changes, d.stats.changes],
    [t.admin.rejected, d.stats.rejected],
  ] as const;
  const settings = [
    ["flagBanner", t.admin.flagBanner, t.admin.flagBannerHint],
    ["visitorTour", t.admin.visitorTour, t.admin.visitorTourHint],
    ["accountGuide", t.admin.accountGuide, t.admin.accountGuideHint],
  ] as const;

  return (
    <>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {stats.map(([label, n], i) => (
          <View key={label} style={{ width: "48%", flexGrow: 1, backgroundColor: i === 0 ? colors.navy : colors.white, borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: i === 0 ? colors.navy : colors.line2 }}>
            <Text weight="bold" size={28} color={i === 0 ? colors.lime : colors.navy}>
              {n}
            </Text>
            <Text size={13} color={i === 0 ? colors.onNavy : colors.slate}>
              {label}
            </Text>
          </View>
        ))}
      </View>

      <SectionTitle>{t.admin.queue}</SectionTitle>
      {d.queue.length ? d.queue.map((p) => <ReviewCard key={p.id} p={p} />) : <EmptyState text={t.admin.queueEmpty} />}

      <SectionTitle>
        {t.admin.reports} ({d.reports.length})
      </SectionTitle>
      {d.reports.length ? (
        d.reports.map((r) => (
          <Card key={r.id} style={{ gap: 8 }}>
            <View style={{ flexDirection: "row", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <View style={{ backgroundColor: colors.warnTint, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 }}>
                <Text weight="semibold" size={12} color={colors.warn}>
                  {t.moderation.reasons[r.reason]}
                </Text>
              </View>
              <Text size={12} color={colors.slate}>
                {r.targetType === "PROJECT" ? t.admin.reportProject : t.admin.reportQuestion}
                {r.author ? ` · @${r.author}` : ""}
              </Text>
            </View>
            <Text weight="medium" color={r.text === null ? colors.slate : colors.ink}>
              {r.text ?? t.admin.reportGone}
            </Text>
            <Text size={12} color={colors.slate}>
              {fmt(t.admin.reportBy, { user: r.reporter })} · {new Date(r.createdAt).toLocaleString()}
            </Text>
            {r.projectId ? <LinkText label={t.projects.details} onPress={() => router.push(`/project/${r.projectId}`)} /> : null}
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Button label={t.admin.reportDismiss} small variant="outline" style={{ flex: 1 }} loading={resolve.isPending && resolve.variables?.id === r.id && resolve.variables.decision === "dismiss"} onPress={() => settle(r.id, "dismiss")} />
              <Button label={t.admin.reportRemove} small variant="danger" style={{ flex: 1 }} loading={resolve.isPending && resolve.variables?.id === r.id && resolve.variables.decision === "remove"} onPress={() => settle(r.id, "remove")} />
            </View>
          </Card>
        ))
      ) : (
        <EmptyState text={t.admin.reportsEmpty} />
      )}

      <SectionTitle>{t.admin.professionals}</SectionTitle>
      {d.professionals.length ? (
        d.professionals.map((u) => (
          <Card key={u.id} style={{ gap: 6 }}>
            <Text weight="bold">@{u.username}</Text>
            <Text size={14} color={colors.slate}>
              {t.labels.role[u.role]} · {u.country}
            </Text>
            {u.professionalProfile ? <Text size={14}>{u.professionalProfile.specialty}</Text> : null}
            {u.professionalProfile?.barNumber ? (
              <Text size={13} color={colors.slate}>
                {u.professionalProfile.barAssociation} · {u.professionalProfile.barNumber}
              </Text>
            ) : null}
            <Button
              label={t.admin.approveProfessional}
              small
              variant="navy"
              style={{ alignSelf: "flex-start", marginTop: 4 }}
              loading={approve.isPending && approve.variables === u.id}
              onPress={() => approve.mutate(u.id, { onSuccess: () => toast(t.app.manage.decisionDone) })}
            />
          </Card>
        ))
      ) : (
        <EmptyState text={t.admin.professionalsEmpty} />
      )}

      <SectionTitle>{t.admin.settings}</SectionTitle>
      <Card style={{ gap: 4 }}>
        {settings.map(([key, label, hint], i) => (
          <View key={key} style={{ flexDirection: "row", gap: 12, alignItems: "center", paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: colors.line2 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text weight="semibold">{label}</Text>
              <Text size={13} color={colors.slate}>
                {hint}
              </Text>
            </View>
            <Switch
              accessibilityLabel={label}
              value={d.settings[key]}
              disabled={toggle.isPending}
              trackColor={{ true: colors.navy, false: colors.line }}
              thumbColor={colors.white}
              onValueChange={() => {
                tap();
                toggle.mutate(key);
              }}
            />
          </View>
        ))}
      </Card>

      <SectionTitle>{t.admin.audit}</SectionTitle>
      {d.audit.length ? (
        <Card style={{ gap: 0 }}>
          {d.audit.slice(0, 15).map((a, i) => (
            <View key={a.id} style={{ paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: colors.line2 }}>
              <Text weight="medium" size={14}>
                {a.action}
              </Text>
              <Text size={12} color={colors.slate}>
                {a.actor ? `@${a.actor} · ` : ""}
                {new Date(a.createdAt).toLocaleString()}
              </Text>
            </View>
          ))}
        </Card>
      ) : (
        <EmptyState text={t.admin.auditEmpty} />
      )}
    </>
  );
}

export default function Manage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const dash = useDashboard();
  const admin = useAdmin();
  const isAdmin = user?.role === "ADMIN";
  const q = isAdmin ? admin : dash;
  return (
    <>
      <StatusBar style="dark" />
      <Screen onRefresh={() => q.refetch()} refreshing={q.isRefetching}>
        <PageHeader title={isAdmin ? t.app.manage.adminTitle : t.app.manage.title} />
        {isAdmin ? <AdminView /> : user?.role === "OWNER" ? <OwnerView /> : null}
      </Screen>
    </>
  );
}
