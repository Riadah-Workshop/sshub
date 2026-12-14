import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform } from "react-native";
import { Screen } from "@/components/states";
import { useToast } from "@/components/toast";
import { Button, Field, Notice, tap } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { errorText } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";

// Edit username, phone, country and city. Same rules as the website's account settings.
export default function EditProfile() {
  const { t } = useI18n();
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ username: user?.username ?? "", phone: user?.phone ?? "", country: user?.country ?? "", city: user?.city ?? "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const save = async () => {
    if (!form.username.trim() || !form.phone.trim() || !form.country.trim() || !form.city.trim()) return setError(t.auth.errors.required);
    setBusy(true);
    setError(null);
    try {
      await api("/me/profile", { method: "POST", body: form });
      await refreshUser();
      tap("success");
      toast(t.account.profile.saved);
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
        <Field label={t.auth.username} value={form.username} onChangeText={set("username")} autoCapitalize="none" autoCorrect={false} autoComplete="username-new" textContentType="nickname" />
        <Field label={t.auth.phone} value={form.phone} onChangeText={set("phone")} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" />
        <Field label={t.auth.country} value={form.country} onChangeText={set("country")} autoComplete="country" textContentType="countryName" />
        <Field label={t.auth.city} value={form.city} onChangeText={set("city")} textContentType="addressCity" />
        <Button label={t.account.profile.save} variant="navy" loading={busy} onPress={save} />
      </Screen>
    </KeyboardAvoidingView>
  );
}
