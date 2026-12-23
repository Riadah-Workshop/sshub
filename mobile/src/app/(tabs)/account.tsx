import Constants from "expo-constants";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Alert, Platform, Pressable, Switch, View } from "react-native";
import { FlagRibbon, Logo } from "@/components/brand";
import { SignInPrompt } from "@/components/sign-in-prompt";
import { PageHeader, Screen } from "@/components/states";
import { useToast } from "@/components/toast";
import { Button, Card, Divider, LinkText, Notice, Row, Text, tap } from "@/components/ui";
import { api, SITE_URL } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { fmt, SUPPORT_EMAIL } from "@/lib/constants";
import { errorText } from "@/lib/errors";
import { LOCALE_NAMES, LOCALES, useI18n, type Locale } from "@/lib/i18n";
import { colors, radius } from "@/lib/theme";

function SettingRow({ label, onPress, value, danger }: { label: string; onPress: () => void; value?: string; danger?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, opacity: pressed ? 0.6 : 1 })}
    >
      <Text weight="medium" color={danger ? colors.danger : colors.ink} style={{ flex: 1 }}>
        {label}
      </Text>
      {value ? (
        <Text size={14} color={colors.slate}>
          {value}
        </Text>
      ) : null}
      <Text color={colors.slate}>›</Text>
    </Pressable>
  );
}

export default function Account() {
  const { t, lang, setLang } = useI18n();
  const { user, logout, biometric, setBiometric } = useAuth();
  const toast = useToast();
  const [bioBusy, setBioBusy] = useState(false);
  const [verifySent, setVerifySent] = useState(false);
  const method = t.app.biometric[biometric.kind ?? "generic"];

  const openSite = (path = "") => WebBrowser.openBrowserAsync(`${SITE_URL}/${lang}${path}`, { toolbarColor: colors.navy, controlsColor: colors.lime });

  const chooseLanguage = () => {
    const pickLang = (l: Locale) => {
      if (l === lang) return;
      // Switching between Arabic and the others flips the layout, which needs a restart on the device.
      if ((l === "ar") !== (lang === "ar") && Platform.OS !== "web")
        Alert.alert(LOCALE_NAMES[l], t.app.account.languageRestart, [
          { text: t.app.common.cancel, style: "cancel" },
          { text: t.app.common.done, onPress: () => setLang(l) },
        ]);
      else setLang(l);
    };
    if (Platform.OS === "web") return pickLang(LOCALES[(LOCALES.indexOf(lang) + 1) % LOCALES.length]);
    Alert.alert(t.app.account.language, undefined, [...LOCALES.map((l) => ({ text: LOCALE_NAMES[l], onPress: () => pickLang(l) })), { text: t.app.common.cancel, style: "cancel" as const }]);
  };

  const signOutOthers = () =>
    Alert.alert(t.account.sessions.title, t.account.sessions.intro, [
      { text: t.app.common.cancel, style: "cancel" },
      {
        text: t.account.sessions.button,
        onPress: async () => {
          try {
            const { count } = await api<{ count: number }>("/me/sessions", { method: "POST" });
            tap("success");
            toast(fmt(t.account.sessions.done, { count }));
          } catch (e) {
            tap("warning");
            toast(errorText(t, e), "error");
          }
        },
      },
    ]);

  const resendVerification = async () => {
    try {
      await api("/me/verify-email", { method: "POST" });
      tap("success");
      setVerifySent(true);
    } catch (e) {
      tap("warning");
      toast(errorText(t, e), "error");
    }
  };

  return (
    <>
      <StatusBar style="dark" />
      <Screen>
        <PageHeader title={t.app.account.title} />

        {!user ? (
          <SignInPrompt />
        ) : (
          <Card style={{ gap: 4 }}>
            <View style={{ flexDirection: "row", gap: 14, alignItems: "center", marginBottom: 6 }}>
              <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.navy, alignItems: "center", justifyContent: "center" }}>
                <Text weight="bold" size={22} color={colors.lime}>
                  {user.username.slice(0, 1).toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text weight="bold" size={18}>
                  @{user.username}
                </Text>
                <Text size={14} color={colors.slate}>
                  {user.email}
                </Text>
              </View>
            </View>
            <Divider />
            <Row label={t.nav.dashboard} value={t.labels.role[user.role]} />
            <Row label={t.app.account.status} value={user.status === "ACTIVE" ? t.app.account.statusActive : t.app.account.statusPending} />
            <Text size={14} color={colors.slate} style={{ paddingVertical: 10 }}>
              {fmt(t.app.account.verification, { level: user.verificationLevel })}
            </Text>
            <Row label={t.auth.country} value={`${user.country} · ${user.city}`} />
          </Card>
        )}

        {user && !user.emailVerifiedAt ? (
          <Notice
            tone="warn"
            action={verifySent ? <Text size={14}>{t.dashboard.verificationSent}</Text> : <LinkText label={t.dashboard.resendVerification} onPress={resendVerification} />}
          >
            {fmt(t.dashboard.emailUnverified, { email: user.email })}
          </Notice>
        ) : null}

        {user && (
          <>
            <Text weight="bold" size={16} style={{ marginTop: 6 }}>
              {t.app.account.security}
            </Text>
            <Card style={{ gap: 8 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text weight="semibold">{fmt(t.app.biometric.toggle, { method })}</Text>
                  <Text size={13} color={colors.slate}>
                    {biometric.kind ? t.app.biometric.toggleHint : t.app.biometric.unavailable}
                  </Text>
                </View>
                <Switch
                  accessibilityLabel={fmt(t.app.biometric.toggle, { method })}
                  value={biometric.enabled}
                  disabled={!biometric.kind || bioBusy}
                  trackColor={{ true: colors.navy, false: colors.line }}
                  thumbColor={colors.white}
                  onValueChange={async (on) => {
                    setBioBusy(true);
                    const ok = await setBiometric(on);
                    setBioBusy(false);
                    if (ok) {
                      tap("success");
                      toast(t.app.common.done);
                    }
                  }}
                />
              </View>
            </Card>
          </>
        )}

        {user && (
          <>
            <Text weight="bold" size={16} style={{ marginTop: 6 }}>
              {t.account.title}
            </Text>
            <Card style={{ paddingVertical: 4 }}>
              <SettingRow label={t.account.profile.title} value={`@${user.username}`} onPress={() => router.push("/settings/profile")} />
              <Divider />
              <SettingRow label={t.account.email.title} onPress={() => router.push("/settings/email")} />
              <Divider />
              <SettingRow label={t.account.password.title} onPress={() => router.push("/settings/password")} />
              <Divider />
              <SettingRow label={t.account.sessions.button} onPress={signOutOthers} />
              <Divider />
              <SettingRow label={t.account.data.button} onPress={() => openSite("/account")} />
              <Divider />
              <SettingRow label={t.moderation.blockedTitle} onPress={() => router.push("/settings/blocked")} />
              <Divider />
              <SettingRow label={t.account.delete.title} danger onPress={() => router.push("/settings/delete")} />
            </Card>
          </>
        )}

        <Card style={{ paddingVertical: 4 }}>
          <SettingRow label={t.app.account.language} value={LOCALE_NAMES[lang]} onPress={chooseLanguage} />
          <Divider />
          <SettingRow label={t.app.account.website} onPress={() => openSite(user ? "/dashboard" : "")} />
        </Card>

        {/* Privacy policy, terms and contact details: reachable by guests too (App Store guidelines 5.1.1 and 1.2). */}
        <Card style={{ paddingVertical: 4 }}>
          <SettingRow label={t.footer.privacy} onPress={() => openSite("/privacy")} />
          <Divider />
          <SettingRow label={t.footer.terms} onPress={() => openSite("/terms")} />
          <Divider />
          <SettingRow label={t.footer.support} value={SUPPORT_EMAIL} onPress={() => openSite("/support")} />
        </Card>

        {user ? <Button label={t.app.account.logout} variant="danger" onPress={logout} /> : null}

        <View style={{ alignItems: "center", gap: 6, marginTop: 10 }}>
          <Logo width={90} />
          <Text size={12} color={colors.slate}>
            {fmt(t.app.account.version, { version: Constants.expoConfig?.version ?? "1.0.0" })}
          </Text>
        </View>
        <View style={{ borderRadius: radius.lg, overflow: "hidden" }}>
          <FlagRibbon />
        </View>
      </Screen>
    </>
  );
}
