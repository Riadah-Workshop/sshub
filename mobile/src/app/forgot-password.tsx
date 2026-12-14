import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform } from "react-native";
import { Screen } from "@/components/states";
import { Button, Field, LinkText, Notice, Text, tap } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { colors } from "@/lib/theme";

// Asks the website to email a reset link. The link opens the website's reset page.
export default function ForgotPassword() {
  const { t } = useI18n();
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(typeof params.email === "string" ? params.email : "");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!email.trim()) return setError(t.auth.errors.required);
    setBusy(true);
    setError(null);
    try {
      await api("/auth/forgot-password", { method: "POST", body: { email: email.trim() } });
      tap("success");
      setSent(true);
    } catch (e) {
      tap("warning");
      const code = e instanceof ApiError ? e.code : "generic";
      setError(code === "offline" ? t.app.common.offline : ((t.auth.errors as Record<string, string>)[code] ?? t.auth.errors.generic));
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen padTop={false}>
        <Text color={colors.slate} style={{ paddingTop: 12 }}>
          {t.auth.forgot.intro}
        </Text>
        {sent ? (
          <Notice tone="ok">{t.auth.forgot.sent}</Notice>
        ) : (
          <>
            {error ? <Notice tone="danger">{error}</Notice> : null}
            <Field
              label={t.auth.email}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="username"
              returnKeyType="send"
              onSubmitEditing={submit}
            />
            <Button label={t.auth.forgot.button} loading={busy} onPress={submit} />
          </>
        )}
        <LinkText label={t.auth.forgot.backToLogin} onPress={() => router.back()} />
      </Screen>
    </KeyboardAvoidingView>
  );
}
