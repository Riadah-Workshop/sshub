import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform } from "react-native";
import { Screen } from "@/components/states";
import { useToast } from "@/components/toast";
import { Button, Check, Field, Notice, Text, tap } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { errorText } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { colors } from "@/lib/theme";

// In-app account deletion (App Store guideline 5.1.1(v)). Needs the password, a tick and a last confirmation.
export default function DeleteAccount() {
  const { t } = useI18n();
  const { user, logout } = useAuth();
  const toast = useToast();
  const [password, setPassword] = useState("");
  const [sure, setSure] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const A = t.account.delete;

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      await api("/me/delete", { method: "POST", body: { password, confirm: true } });
      tap("success");
      toast(A.done);
      // Signing out sends the user to the welcome screen (the routes in _layout.tsx are guarded).
      await logout();
    } catch (e) {
      tap("warning");
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  const submit = () => {
    if (!password || !sure) return setError(t.auth.errors.required);
    Alert.alert(A.title, A.confirm, [
      { text: t.app.common.cancel, style: "cancel" },
      { text: A.button, style: "destructive", onPress: run },
    ]);
  };

  if (user?.role === "ADMIN") {
    return (
      <Screen padTop={false}>
        <Notice tone="warn">{t.auth.errors.adminDelete}</Notice>
      </Screen>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen padTop={false}>
        <Text color={colors.danger} style={{ paddingTop: 12 }}>
          {A.intro}
        </Text>
        {error ? <Notice tone="danger">{error}</Notice> : null}
        <Field label={A.password} value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" textContentType="password" />
        <Check label={A.confirm} value={sure} onChange={setSure} />
        <Button label={A.button} variant="danger" loading={busy} disabled={!password || !sure} onPress={submit} />
      </Screen>
    </KeyboardAvoidingView>
  );
}
