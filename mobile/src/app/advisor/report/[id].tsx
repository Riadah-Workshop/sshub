import { Stack, useLocalSearchParams } from "expo-router";
import { useState, type ReactNode } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Share, View } from "react-native";
import { ErrorState, Screen, Skeleton } from "@/components/states";
import { useToast } from "@/components/toast";
import { Button, Card, Chip, Field, Notice, Row, Text, tap } from "@/components/ui";
import { addWeeks, useAdvisorHub, useReport, type PlanTask, type Report, type TaskStatus } from "@/lib/advisor";
import { api } from "@/lib/api";
import { fmt, usd } from "@/lib/constants";
import { errorText } from "@/lib/errors";
import { useI18n, type Dict } from "@/lib/i18n";
import { useAction } from "@/lib/queries";
import { colors, radius } from "@/lib/theme";

const TABS = ["overview", "valuation", "partnership", "feasibility", "market", "agreement", "plan", "advice"] as const;
type Tab = (typeof TABS)[number];
type A = Dict["advisor"];

export default function ReportScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const q = useReport(id);
  const [tab, setTab] = useState<Tab>("overview");

  if (q.isPending)
    return (
      <Screen padTop={false}>
        <Skeleton count={3} height={140} />
      </Screen>
    );
  if (q.isError || !q.data.report.content)
    return (
      <Screen padTop={false}>
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      </Screen>
    );
  const r = q.data.report;
  const a = t.advisor;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Stack.Screen options={{ title: r.project.title }} />
      <Screen padTop={false} onRefresh={() => q.refetch()} refreshing={q.isRefetching}>
        {r.viewer === "investor" && <Notice>{a.viewer.investor}</Notice>}
        {r.viewer === "lawyer" && <Notice>{a.viewer.lawyer}</Notice>}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginHorizontal: -20, marginTop: 8 }}
          contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
          accessibilityRole="tablist"
        >
          {TABS.map((k) => (
            <Chip key={k} label={a.tabs[k]} selected={tab === k} onPress={() => setTab(k)} />
          ))}
        </ScrollView>
        {tab === "overview" && <Overview r={r} a={a} />}
        {tab === "valuation" && <Valuation r={r} a={a} />}
        {tab === "partnership" && <Partnership r={r} a={a} />}
        {tab === "feasibility" && <Feasibility r={r} a={a} />}
        {tab === "market" && <Market r={r} a={a} />}
        {tab === "agreement" && <Agreement r={r} a={a} />}
        {tab === "plan" && <Plan r={r} a={a} />}
        {tab === "advice" && (
          <>
            <Box title={a.dos}>
              <Bullets items={r.content!.dos} tone="ok" />
            </Box>
            <Box title={a.donts}>
              <Bullets items={r.content!.donts} tone="warn" />
            </Box>
            <Box title={a.tips}>
              <Bullets items={r.content!.tips} />
            </Box>
          </>
        )}
        {(r.viewer === "owner" || r.viewer === "admin") && <SharePanel r={r} a={a} />}
        <Text size={12} color={colors.slate}>
          {a.disclaimer}
        </Text>
      </Screen>
    </KeyboardAvoidingView>
  );
}

// ---------- Building blocks ----------

function Box({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card style={{ gap: 10 }}>
      <Text weight="bold" size={17} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </Card>
  );
}

function Bullets({ items, tone }: { items: string[]; tone?: "ok" | "warn" }) {
  const dot = tone === "ok" ? colors.ok : tone === "warn" ? colors.warn : colors.navy;
  return (
    <View style={{ gap: 8 }}>
      {items.map((x, i) => (
        <View key={i} style={{ flexDirection: "row", gap: 10 }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: dot, marginTop: 10 }} />
          <Text style={{ flex: 1 }}>{x}</Text>
        </View>
      ))}
    </View>
  );
}

function Big({ children, color = colors.navy }: { children: ReactNode; color?: string }) {
  return (
    <Text weight="bold" size={24} color={color} style={{ lineHeight: 34 }}>
      {children}
    </Text>
  );
}

// ---------- Tabs ----------

function Overview({ r, a }: { r: Report; a: A }) {
  const c = r.content!;
  return (
    <>
      <View style={{ backgroundColor: colors.navy, borderRadius: radius.lg, padding: 20, gap: 14 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <View style={{ width: 72, height: 72, borderRadius: 36, borderWidth: 4, borderColor: colors.lime, alignItems: "center", justifyContent: "center" }}>
            <Text weight="bold" size={24} color={colors.lime}>
              {c.health.score}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text size={12} color={colors.onNavy}>
              {a.health}
            </Text>
            <Text weight="bold" size={18} color={colors.white}>
              {c.health.label}
            </Text>
          </View>
        </View>
        <Text color={colors.onNavy}>{c.summary}</Text>
        <Row2 label={a.recommended} value={a.forms[c.partnership.recommendedForm]} />
        <Row2 label={a.partnerShare} value={`${c.partnership.partnerShareLow}% – ${c.partnership.partnerShareHigh}%`} />
        <Row2 label={a.verdict} value={a.verdicts[c.feasibility.verdict]} />
      </View>
      <Box title={a.strengths}>
        <Bullets items={c.health.strengths} tone="ok" />
      </Box>
      <Box title={a.weaknesses}>
        <Bullets items={c.health.weaknesses} tone="warn" />
      </Box>
    </>
  );
}

function Row2({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
      <Text size={14} color={colors.onNavy}>
        {label}
      </Text>
      <Text weight="bold" size={14} color={colors.lime} style={{ flexShrink: 1 }}>
        {value}
      </Text>
    </View>
  );
}

function Valuation({ r, a }: { r: Report; a: A }) {
  const c = r.content!;
  const f = r.figures;
  return (
    <>
      <Box title={a.indicativeValue}>
        {f.valuation.method === "idea" || f.valuation.method === "missing" ? (
          <Text color={colors.slate}>{a.methods[f.valuation.method]}</Text>
        ) : (
          <>
            <Big>
              {usd(f.valuation.low)} – {usd(f.valuation.high)}
            </Big>
            <Text size={13} color={colors.slate}>
              {a.methods[f.valuation.method]}
            </Text>
          </>
        )}
        {f.negativeEquity && <Notice tone="danger">{a.negativeEquity}</Notice>}
        <Text>{c.valuation.narrative}</Text>
      </Box>
      <Box title={a.netAssets}>
        <Row label={a.land} value={usd(f.netAssets.land)} />
        <Row label={a.machinery} value={usd(f.netAssets.machinery)} />
        <Row label={a.inventory} value={usd(f.netAssets.inventory)} />
        <Row label={a.receivables} value={usd(f.netAssets.receivables)} />
        <Row label={a.cash} value={usd(f.netAssets.cash)} />
        <Row label={a.debts} value={usd(-f.netAssets.debts)} />
        <Row label={a.netAssets} value={usd(f.netAssets.value)} />
      </Box>
      <Box title={a.adjustments}>
        {f.earnings && <Row label={fmt(a.earningsMethod, { low: f.earnings.multipleLow, high: f.earnings.multipleHigh })} value={`${usd(f.earnings.low)} – ${usd(f.earnings.high)}`} />}
        <Bullets items={c.valuation.adjustments} />
        {c.valuation.recommendIndependentValuer && <Notice tone="warn">{a.independentValuer}</Notice>}
      </Box>
    </>
  );
}

function Partnership({ r, a }: { r: Report; a: A }) {
  const p = r.content!.partnership;
  return (
    <>
      <Box title={a.recommended}>
        <Big>{a.forms[p.recommendedForm]}</Big>
        <Text>{p.why}</Text>
        <Row label={a.partnerShare} value={`${p.partnerShareLow}% – ${p.partnerShareHigh}%`} />
        {r.figures.partnerShare && <Row label={a.computedShare.split(":")[0]} value={`${r.figures.partnerShare.low}% – ${r.figures.partnerShare.high}%`} />}
        <View style={{ gap: 2 }}>
          <Text size={14} color={colors.slate}>
            {a.profitSplit}
          </Text>
          <Text weight="semibold">{p.profitSplit}</Text>
        </View>
        <View style={{ gap: 2 }}>
          <Text size={14} color={colors.slate}>
            {a.partnerRole}
          </Text>
          <Text weight="semibold">{p.partnerRole}</Text>
        </View>
      </Box>
      <Box title={a.governance}>
        <Bullets items={p.governance} />
      </Box>
      <Box title={a.exitOptions}>
        <Bullets items={p.exitOptions} />
      </Box>
      {p.alternatives.length > 0 && (
        <Box title={a.alternatives}>
          {p.alternatives.map((x, i) => (
            <View key={i} style={{ backgroundColor: colors.paper, borderRadius: radius.md, padding: 14, gap: 4 }}>
              <Text weight="bold">{x.form}</Text>
              <Text size={13} color={colors.slate}>
                {a.when}: {x.when}
              </Text>
              <Text size={13} color={colors.ok}>
                + {x.pros}
              </Text>
              <Text size={13} color={colors.warn}>
                − {x.cons}
              </Text>
            </View>
          ))}
        </Box>
      )}
    </>
  );
}

function Feasibility({ r, a }: { r: Report; a: A }) {
  const f = r.content!.feasibility;
  return (
    <>
      <Box title={a.verdict}>
        <Big color={f.verdict === "NOT_VIABLE" ? colors.danger : colors.navy}>{a.verdicts[f.verdict]}</Big>
        <Text>{f.verdictReason}</Text>
        <Row label={a.breakEven} value={fmt(a.months, { n: f.breakEvenMonths })} />
        <Row label={a.payback} value={fmt(a.years, { n: f.paybackYears })} />
      </Box>
      <Box title={a.scenarios}>
        {f.scenarios.map((s, i) => {
          const profit = s.monthlyRevenue - s.monthlyCosts;
          return (
            <View key={i} style={{ backgroundColor: colors.paper, borderRadius: radius.md, padding: 14, gap: 4 }}>
              <Text weight="bold">{s.name}</Text>
              <Text size={13} color={colors.slate}>
                {s.note}
              </Text>
              <Row label={a.revenue} value={usd(s.monthlyRevenue)} />
              <Row label={a.costs} value={usd(s.monthlyCosts)} />
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text size={14} color={colors.slate}>
                  {a.profit}
                </Text>
                <Text weight="bold" color={profit >= 0 ? colors.ok : colors.danger}>
                  {usd(profit)}
                </Text>
              </View>
            </View>
          );
        })}
      </Box>
      <Box title={a.useOfFunds}>
        {f.useOfFunds.map((u, i) => (
          <Row key={i} label={u.item} value={usd(u.amount)} />
        ))}
      </Box>
      <Box title={a.assumptions}>
        <Bullets items={f.assumptions} />
      </Box>
      <Box title={a.risks}>
        {f.risks.map((x, i) => (
          <View key={i} style={{ backgroundColor: colors.warnTint, borderRadius: radius.md, padding: 14, gap: 4 }}>
            <Text weight="semibold" color={colors.warn}>
              {x.risk}
            </Text>
            <Text size={13}>
              {a.mitigation}: {x.mitigation}
            </Text>
          </View>
        ))}
      </Box>
    </>
  );
}

function Market({ r, a }: { r: Report; a: A }) {
  const m = r.content!.market;
  return (
    <>
      <Box title={a.marketNotes}>
        <Text>{m.notes}</Text>
      </Box>
      <Box title={a.competitors}>
        {m.competitors.map((x, i) => (
          <View key={i} style={{ backgroundColor: colors.paper, borderRadius: radius.md, padding: 14, gap: 4 }}>
            <Text weight="bold">
              {x.name}
              <Text size={13} color={colors.slate}>{`  ·  ${x.kind}`}</Text>
            </Text>
            <Text size={14}>{x.notes}</Text>
            <Text size={13} color={colors.ok}>
              {a.differentiate}: {x.differentiate}
            </Text>
          </View>
        ))}
      </Box>
    </>
  );
}

// ---------- Agreement and lawyer review ----------

function Agreement({ r, a }: { r: Report; a: A }) {
  const g = r.content!.agreement;
  const text = [g.title, "", ...g.clauses.flatMap((c, i) => [`${i + 1}. ${c.heading}`, c.body, ""])].join("\n");
  return (
    <>
      <Notice tone="warn">{a.agreementNote}</Notice>
      <Box title={g.title}>
        {g.clauses.map((c, i) => (
          <View key={i} style={{ gap: 2 }}>
            <Text weight="bold">{`${i + 1}. ${c.heading}`}</Text>
            <Text>{c.body}</Text>
          </View>
        ))}
        <Button label={a.copy} variant="outline" small style={{ alignSelf: "flex-start" }} onPress={() => Share.share({ message: text, title: g.title })} />
      </Box>
      <Box title={a.lawyerChecklist}>
        <Bullets items={g.lawyerChecklist} />
      </Box>
      {(r.viewer === "owner" || r.viewer === "admin") && <LegalRequest r={r} a={a} />}
      {r.viewer === "lawyer" && <LawyerReply r={r} a={a} />}
    </>
  );
}

function LegalRequest({ r, a }: { r: Report; a: A }) {
  const { t, lang } = useI18n();
  const toast = useToast();
  const hub = useAdvisorHub(r.project.id);
  const lawyers = hub.data?.lawyers ?? [];
  const [lawyerId, setLawyerId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const send = useAction(() => api(`/advisor/reports/${r.id}/legal`, { method: "POST", body: { lawyerId, message } }));
  return (
    <Box title={a.legal.title}>
      {r.reviews.map((v) => (
        <View key={v.id} style={{ backgroundColor: colors.paper, borderRadius: radius.md, padding: 14, gap: 4 }}>
          <Text weight="semibold">
            {v.lawyer} · {a.legal.status[v.status]}
          </Text>
          <Text size={12} color={colors.slate}>
            {new Date(v.updatedAt).toLocaleDateString(lang)}
          </Text>
          {v.notes ? (
            <>
              <Text size={13} color={colors.slate}>
                {a.legal.notes}
              </Text>
              <Text>{v.notes}</Text>
            </>
          ) : null}
        </View>
      ))}
      <Text color={colors.slate}>{a.legal.hint}</Text>
      {lawyers.length === 0 ? (
        <Text color={colors.slate}>{a.legal.none}</Text>
      ) : (
        <>
          <Text weight="medium" size={14} color={colors.slate2}>
            {a.legal.choose}
          </Text>
          <View style={{ gap: 8 }}>
            {lawyers.map((l) => (
              <Pressable
                key={l.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: lawyerId === l.id }}
                onPress={() => {
                  tap();
                  setLawyerId(l.id);
                }}
                style={{ padding: 12, borderRadius: radius.md, borderWidth: lawyerId === l.id ? 2 : 1, borderColor: lawyerId === l.id ? colors.navy : colors.line, backgroundColor: lawyerId === l.id ? colors.limeTint : colors.white }}
              >
                <Text weight="semibold">{l.username}</Text>
                <Text size={13} color={colors.slate}>
                  {[l.specialty, l.barAssociation, l.country].filter(Boolean).join(" · ")}
                </Text>
              </Pressable>
            ))}
          </View>
          <Field label={a.legal.message} optional value={message} onChangeText={setMessage} multiline maxLength={2000} style={{ minHeight: 80 }} />
          <Button
            label={a.legal.request}
            variant="navy"
            disabled={!lawyerId}
            loading={send.isPending}
            onPress={() =>
              send.mutate(undefined, {
                onSuccess: () => {
                  tap("success");
                  toast(a.legal.requested);
                  setMessage("");
                },
                onError: (e) => toast(errorText(t, e), "error"),
              })
            }
          />
        </>
      )}
    </Box>
  );
}

function LawyerReply({ r, a }: { r: Report; a: A }) {
  const { t } = useI18n();
  const toast = useToast();
  const review = r.reviews[0];
  const [notes, setNotes] = useState(review?.notes ?? "");
  const send = useAction((status: string) => api(`/advisor/legal/${review!.id}`, { method: "POST", body: { status, notes } }));
  if (!review) return null;
  const go = (status: string) =>
    send.mutate(status, {
      onSuccess: () => {
        tap("success");
        toast(status === "IN_REVIEW" ? a.legal.status.IN_REVIEW : a.lawyer.sent);
      },
      onError: (e) => toast(errorText(t, e), "error"),
    });
  return (
    <Box title={a.lawyer.notes}>
      <Text size={13} color={colors.slate}>
        {a.legal.status[review.status]}
      </Text>
      {review.message ? <Notice>{review.message}</Notice> : null}
      <Field label={a.lawyer.notes} value={notes} onChangeText={setNotes} multiline maxLength={8000} style={{ minHeight: 160 }} />
      {review.status === "REQUESTED" && <Button label={a.lawyer.start} variant="outline" onPress={() => go("IN_REVIEW")} />}
      <Button label={a.lawyer.done} variant="navy" loading={send.isPending} onPress={() => go("DONE")} />
      <Button label={a.lawyer.decline} variant="danger" onPress={() => go("DECLINED")} />
    </Box>
  );
}

// ---------- Follow-up plan ----------

function Plan({ r, a }: { r: Report; a: A }) {
  const { lang } = useI18n();
  const owner = r.viewer === "owner" || r.viewer === "admin";
  const start = useAction(() => api(`/advisor/reports/${r.id}/plan`, { method: "POST", body: { start: new Date().toISOString().slice(0, 10) } }));
  const done = r.tasks.filter((x) => x.status === "DONE" || x.status === "SKIPPED").length;
  const total = r.tasks.length;
  return (
    <>
      <Card style={{ gap: 10 }}>
        <Text color={colors.slate}>{a.plan.intro}</Text>
        {r.planStart ? (
          <>
            <Text weight="semibold">{fmt(a.plan.startedOn, { date: new Date(r.planStart).toLocaleDateString(lang) })}</Text>
            <View style={{ height: 10, borderRadius: 5, backgroundColor: colors.mist, overflow: "hidden" }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: total, now: done }}>
              <View style={{ width: `${total ? (done / total) * 100 : 0}%`, height: "100%", backgroundColor: colors.lime }} />
            </View>
            <Text size={13} color={colors.slate}>
              {fmt(a.plan.progress, { done, total })}
            </Text>
          </>
        ) : owner ? (
          <Button label={a.plan.start} variant="navy" loading={start.isPending} onPress={() => start.mutate(undefined, { onSuccess: () => tap("success") })} />
        ) : null}
      </Card>
      {r.content!.plan.map((ph, pi) => (
        <Card key={pi} style={{ gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: colors.lime, alignItems: "center", justifyContent: "center" }}>
              <Text weight="bold" size={13} color={colors.navyDeep}>
                {pi + 1}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text weight="bold" size={16}>
                {ph.name}
              </Text>
              <Text size={12} color={colors.slate}>
                {fmt(a.plan.weeks, { from: ph.startWeek + 1, to: ph.startWeek + ph.weeks })}
              </Text>
            </View>
          </View>
          <Text size={14} color={colors.slate}>
            {ph.goal}
          </Text>
          {r.tasks
            .filter((x) => x.phase === pi + 1)
            .map((task) => (
              <TaskRow key={task.id} task={task} a={a} owner={owner} planStart={r.planStart} />
            ))}
        </Card>
      ))}
    </>
  );
}

const STATUSES: TaskStatus[] = ["TODO", "DOING", "DONE", "SKIPPED"];

function TaskRow({ task, a, owner, planStart }: { task: PlanTask; a: A; owner: boolean; planStart: string | null }) {
  const { t, lang } = useI18n();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState(task.note ?? "");
  const [question, setQuestion] = useState("");
  const [now] = useState(() => Date.now());
  const update = useAction((body: { status?: TaskStatus; note?: string }) => api(`/advisor/tasks/${task.id}`, { method: "POST", body }));
  const ask = useAction((q: string) => api(`/advisor/tasks/${task.id}/ask`, { method: "POST", body: { question: q } }));
  const due = planStart ? addWeeks(planStart, task.startWeek + task.weeks) : null;
  const finished = task.status === "DONE" || task.status === "SKIPPED";
  const overdue = !!due && !finished && due.getTime() < now;

  return (
    <View style={{ borderRadius: radius.md, borderWidth: 1, borderColor: finished ? "#CFE7CC" : colors.line2, backgroundColor: finished ? "#F3FAF2" : colors.white, padding: 14, gap: 8 }}>
      <Text weight="semibold" color={task.status === "DONE" ? colors.ok : colors.ink}>
        {task.title}
      </Text>
      <Text size={14} color={colors.slate}>
        {task.detail}
      </Text>
      {due && (
        <Text size={13} weight={overdue ? "semibold" : "regular"} color={overdue ? colors.danger : colors.slate}>
          {fmt(a.plan.due, { date: due.toLocaleDateString(lang) })}
          {overdue ? ` · ${a.plan.overdue}` : ""}
        </Text>
      )}
      {owner ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {STATUSES.map((s) => (
            <Chip key={s} label={a.plan.status[s]} tone={s === "DONE" ? "lime" : "navy"} selected={task.status === s} onPress={() => update.mutate({ status: s })} />
          ))}
        </View>
      ) : (
        <Text size={13} color={colors.navy}>
          {a.plan.status[task.status]}
        </Text>
      )}
      {owner && (
        <>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} hitSlop={8}>
            <Text weight="semibold" size={14} color={colors.navy} style={{ textDecorationLine: "underline" }}>
              {a.plan.ask}
            </Text>
          </Pressable>
          {open && (
            <View style={{ gap: 10 }}>
              {task.messages.map((m) => (
                <View key={m.id} style={{ gap: 6 }}>
                  <View style={{ alignSelf: "flex-start", backgroundColor: colors.mist, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 8 }}>
                    <Text size={14}>{m.question}</Text>
                  </View>
                  {m.answer ? (
                    <View style={{ backgroundColor: colors.limeTint, borderRadius: radius.md, padding: 12 }}>
                      <Text size={14}>{m.answer}</Text>
                    </View>
                  ) : null}
                </View>
              ))}
              <Field label={a.plan.askButton} placeholder={a.plan.askPlaceholder} value={question} onChangeText={setQuestion} multiline maxLength={1000} style={{ minHeight: 70 }} />
              <Button
                label={ask.isPending ? a.plan.asking : a.plan.askButton}
                small
                variant="navy"
                disabled={question.trim().length < 3}
                loading={ask.isPending}
                style={{ alignSelf: "flex-start" }}
                onPress={() =>
                  ask.mutate(question.trim(), {
                    onSuccess: () => setQuestion(""),
                    onError: (e) => toast(errorText(t, e), "error"),
                  })
                }
              />
              <Field label={a.plan.note} value={note} onChangeText={setNote} multiline maxLength={2000} style={{ minHeight: 70 }} />
              <Button label={a.plan.saveNote} small variant="outline" style={{ alignSelf: "flex-start" }} onPress={() => update.mutate({ note }, { onSuccess: () => toast(t.app.common.saved) })} />
            </View>
          )}
        </>
      )}
    </View>
  );
}

// ---------- Sharing ----------

function SharePanel({ r, a }: { r: Report; a: A }) {
  const { t } = useI18n();
  const toast = useToast();
  const hub = useAdvisorHub(r.project.id);
  const share = useAction((v: { userId: string; on: boolean }) => api(`/advisor/reports/${r.id}/share`, { method: "POST", body: v }));
  const candidates = hub.data?.candidates ?? [];
  const shared = new Set(r.shares.map((x) => x.userId));
  return (
    <Box title={a.share.title}>
      <Text color={colors.slate}>{a.share.hint}</Text>
      {candidates.length === 0 && <Text color={colors.slate}>{a.share.none}</Text>}
      {candidates.map((c) => {
        const on = shared.has(c.id);
        return (
          <View key={c.id} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6 }}>
            <View style={{ flex: 1 }}>
              <Text weight="semibold">@{c.username}</Text>
              <Text size={12} color={on ? colors.ok : colors.slate}>
                {on ? a.share.shared : c.country}
              </Text>
            </View>
            <Button
              small
              label={on ? a.share.unshare : a.share.share}
              variant={on ? "outline" : "navy"}
              onPress={() => share.mutate({ userId: c.id, on: !on }, { onError: (e) => toast(errorText(t, e), "error") })}
            />
          </View>
        );
      })}
    </Box>
  );
}
