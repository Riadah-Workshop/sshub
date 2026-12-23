import { useState } from "react";
import { Alert, Modal, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useToast } from "@/components/toast";
import { Text, tap } from "@/components/ui";
import { api } from "@/lib/api";
import { fmt } from "@/lib/constants";
import { errorText } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { useAction } from "@/lib/queries";
import { colors, radius } from "@/lib/theme";

export const REPORT_REASONS = ["SPAM", "FRAUD", "OFFENSIVE", "MISLEADING", "OTHER"] as const;

type Target = { projectId: string } | { questionId: string; username: string };

// The "⋯" button on a project or a question: report it to the administrators or block its author
// (App Store guideline 1.2). A bottom sheet rather than an alert, because Android alerts show three buttons at most.
export function ContentMenu({ target, onNavy, onBlocked }: { target: Target; onNavy?: boolean; onBlocked?: () => void }) {
  const { t } = useI18n();
  const m = t.moderation;
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<"closed" | "menu" | "reasons">("closed");
  const isProject = "projectId" in target;

  const report = useAction((reason: string) =>
    api(isProject ? `/projects/${target.projectId}/report` : `/questions/${target.questionId}/report`, { method: "POST", body: { reason } }),
  );
  const block = useAction(() => api("/blocks", { method: "POST", body: isProject ? { projectId: target.projectId } : { questionId: target.questionId } }));

  const close = () => setStep("closed");
  const sendReport = (reason: string) => {
    close();
    report.mutate(reason, {
      onSuccess: () => {
        tap("success");
        toast(m.reported);
      },
      onError: (e) => toast(errorText(t, e), "error"),
    });
  };
  const blockLabel = isProject ? m.blockOwner : fmt(m.blockAsker, { user: target.username });
  const confirmBlock = () => {
    close();
    Alert.alert(blockLabel, m.blockConfirm, [
      { text: t.app.common.cancel, style: "cancel" },
      {
        text: m.block,
        style: "destructive",
        onPress: () =>
          block.mutate(undefined, {
            onSuccess: () => {
              tap("success");
              toast(m.blocked);
              onBlocked?.();
            },
            onError: (e) => toast(errorText(t, e), "error"),
          }),
      },
    ]);
  };

  const options =
    step === "reasons"
      ? REPORT_REASONS.map((r) => ({ label: m.reasons[r], onPress: () => sendReport(r), danger: false }))
      : [
          { label: isProject ? m.reportProject : m.reportQuestion, onPress: () => setStep("reasons"), danger: false },
          { label: blockLabel, onPress: confirmBlock, danger: true },
        ];

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={m.more}
        hitSlop={8}
        onPress={() => {
          tap();
          setStep("menu");
        }}
        style={
          onNavy
            ? { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.14)" }
            : { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" }
        }
      >
        <Text weight="bold" size={18} color={onNavy ? colors.white : colors.slate} style={{ lineHeight: 20 }}>
          ⋯
        </Text>
      </Pressable>
      <Modal visible={step !== "closed"} transparent animationType="fade" onRequestClose={close}>
        <Pressable accessibilityLabel={t.app.common.cancel} onPress={close} style={{ flex: 1, backgroundColor: "rgba(2,29,87,0.45)", justifyContent: "flex-end" }}>
          {/* Presses inside the sheet must not close it. */}
          <Pressable onPress={() => {}} style={{ backgroundColor: colors.white, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, paddingHorizontal: 20, paddingTop: 18, paddingBottom: insets.bottom + 14, gap: 2 }}>
            {step === "reasons" ? (
              <Text weight="bold" size={16} style={{ paddingBottom: 8 }} accessibilityRole="header">
                {m.reasonTitle}
              </Text>
            ) : null}
            {options.map((o) => (
              <Pressable key={o.label} accessibilityRole="button" onPress={o.onPress} style={({ pressed }) => ({ paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: colors.line2, opacity: pressed ? 0.6 : 1 })}>
                <Text weight="medium" size={16} color={o.danger ? colors.danger : colors.ink}>
                  {o.label}
                </Text>
              </Pressable>
            ))}
            <Pressable accessibilityRole="button" onPress={close} style={{ paddingVertical: 15, alignItems: "center" }}>
              <Text weight="semibold" size={16} color={colors.slate}>
                {t.app.common.cancel}
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
