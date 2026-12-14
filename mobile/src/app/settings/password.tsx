import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform } from "react-native";
import { Screen } from "@/components/states";
import { useToast } from "@/components/toast";
import { Button, Field, Notice, tap } from "@/components/ui";
import { api } from "@/lib/api";
import { errorText } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";

// Change the password: needs the current one. This device stays signed in; all others are signed out.
export default function ChangePassword() {
  const { t } = useI18n();
  const toast = useToast();
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const A = t.account.password;

  const submit = async () => {
    if (!current || !password) return setError(t.auth.errors.required);
    if (password.length < 10) return setError(t.auth.errors.passwordShort);
    if (password !== confirm) return setError(t.auth.errors.passwordMismatch);
    setBusy(true);
    setError(null);
    try {
      await api("/me/password", { method: "POST", body: { current, password } });
      tap("success");
      toast(A.done);
      router.back();
    } catch (e) {
      tap("warning");
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen padTop={false}>
        {error ? <Notice tone="danger">{error}</Notice> : null}
        <Field label={A.current} value={current} onChangeText={setCurrent} secureTextEntry autoComplete="current-password" textContentType="password" />
        {/* "new-password" lets iOS / Android suggest a strong password and update the saved log-in. */}
        <Field
          label={A.new}
          hint={t.auth.errors.passwordShort}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
          passwordRules="minlength: 10;"
        />
        <Field label={A.confirm} value={confirm} onChangeText={setConfirm} secureTextEntry autoComplete="new-password" textContentType="newPassword" onSubmitEditing={submit} />
        <Button label={A.button} variant="navy" loading={busy} onPress={submit} />
      </Screen>
    </KeyboardAvoidingView>
  );
}
