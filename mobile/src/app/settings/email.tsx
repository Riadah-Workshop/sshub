import { useState } from "react";
import { KeyboardAvoidingView, Platform } from "react-native";
import { Screen } from "@/components/states";
import { Button, Field, Notice, Row, tap } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { fmt } from "@/lib/constants";
import { errorText } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";

// Change the account email: needs the current password; the address changes once the link
// sent to the new address is opened. The old address is told by email.
export default function ChangeEmail() {
  const { t } = useI18n();
  const { user } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const A = t.account.email;

  const submit = async () => {
    if (!email.trim() || !password) return setError(t.auth.errors.required);
    setBusy(true);
    setError(null);
    try {
      await api("/me/email", { method: "POST", body: { email: email.trim(), password } });
      tap("success");
      setSentTo(email.trim());
      setPassword("");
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
        <Row label={A.current} value={`${user?.email ?? ""} · ${user?.emailVerifiedAt ? A.verified : A.unverified}`} />
        {sentTo ? <Notice tone="ok">{fmt(A.sent, { email: sentTo })}</Notice> : null}
        {error ? <Notice tone="danger">{error}</Notice> : null}
        <Field label={A.newEmail} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" />
        <Field label={A.password} value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" textContentType="password" onSubmitEditing={submit} />
        <Button label={A.button} variant="navy" loading={busy} onPress={submit} />
      </Screen>
    </KeyboardAvoidingView>
  );
}
