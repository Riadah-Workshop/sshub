import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useToast } from "@/components/toast";
import { Button, Field, Text, tap } from "@/components/ui";
import { api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { useAction } from "@/lib/queries";
import { colors, radius } from "@/lib/theme";

// Sheet where a project owner answers an investor's public question.
export default function AnswerSheet() {
  const { id, q } = useLocalSearchParams<{ id: string; q?: string }>();
  const { t } = useI18n();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const [answer, setAnswer] = useState("");
  const send = useAction((a: string) => api(`/questions/${id}/answer`, { method: "POST", body: { answer: a } }));

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.white }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={{ padding: 20, paddingBottom: insets.bottom + 20, gap: 14 }}>
        <Text weight="bold" size={20} accessibilityRole="header">
          {t.project.answerLabel}
        </Text>
        {q ? (
          <View style={{ backgroundColor: colors.mist, borderRadius: radius.md, padding: 14 }}>
            <Text weight="medium">{q}</Text>
          </View>
        ) : null}
        <Field label={t.project.answerLabel} value={answer} onChangeText={setAnswer} multiline autoFocus />
        <Button
          label={t.project.answerButton}
          variant="navy"
          disabled={!answer.trim()}
          loading={send.isPending}
          onPress={() =>
            send.mutate(answer.trim(), {
              onSuccess: () => {
                tap("success");
                toast(t.app.common.sent);
                router.back();
              },
              onError: () => toast(t.auth.errors.generic, "error"),
            })
          }
        />
      </View>
    </KeyboardAvoidingView>
  );
}
