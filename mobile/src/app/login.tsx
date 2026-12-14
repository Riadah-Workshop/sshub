import { router } from "expo-router";
import { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, View, type TextInputInstance } from "react-native";
import { Logo } from "@/components/brand";
import { Screen } from "@/components/states";
import { Button, Field, LinkText, Notice, Text, tap } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { colors } from "@/lib/theme";

export default function Login() {
  const { t } = useI18n();
  const { login, biometric } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pwRef = useRef<TextInputInstance>(null);

  const submit = async () => {
    if (!email.trim() || !password) return setError(t.auth.errors.required);
    setBusy(true);
    setError(null);
    try {
      await login(email.trim(), password);
      tap("success");
      // Offer Face ID / fingerprint right after the first password log-in.
      if (biometric.kind && !biometric.enabled) setTimeout(() => router.push("/biometric"), 350);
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
        <View style={{ alignItems: "center", paddingVertical: 24, gap: 8 }}>
          <Logo width={140} />
          <Text color={colors.slate}>{t.nav.tagline}</Text>
        </View>
        {error ? <Notice tone="danger">{error}</Notice> : null}
        {/* autoComplete / textContentType let iOS Keychain and Google Password Manager fill and save the log-in. */}
        <Field
          label={t.auth.email}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="username"
          returnKeyType="next"
          onSubmitEditing={() => pwRef.current?.focus()}
        />
        <Field
          ref={pwRef}
          label={t.auth.password}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={submit}
        />
        <Button label={t.auth.loginButton} loading={busy} onPress={submit} />
        <View style={{ alignItems: "center" }}>
          <LinkText label={t.auth.forgotLink} onPress={() => router.push({ pathname: "/forgot-password", params: { email: email.trim() } })} />
        </View>
        <View style={{ flexDirection: "row", justifyContent: "center", gap: 6, paddingTop: 8 }}>
          <Text color={colors.slate}>{t.auth.noAccount}</Text>
          <LinkText label={t.auth.registerTitle} onPress={() => router.replace("/register")} />
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
