import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HeroArcs, Logo } from "@/components/brand";
import { Button, LinkText, Text } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { LOCALE_NAMES, LOCALES, useI18n } from "@/lib/i18n";
import { colors } from "@/lib/theme";

export default function Welcome() {
  const { t, lang, setLang } = useI18n();
  const { continueAsGuest } = useAuth();
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1, backgroundColor: colors.navy }}>
      <StatusBar style="light" />
      <HeroArcs height={220} top={insets.top + 70} />
      <View style={{ flex: 1, paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20, paddingHorizontal: 24, justifyContent: "space-between" }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Logo width={118} light />
          <View style={{ flexDirection: "row", gap: 4 }} accessibilityLabel={t.nav.language}>
            {LOCALES.map((l) => (
              <Text
                key={l}
                accessibilityRole="button"
                accessibilityState={{ selected: l === lang }}
                accessibilityLabel={LOCALE_NAMES[l]}
                onPress={() => setLang(l)}
                weight={l === lang ? "bold" : "regular"}
                size={13}
                color={l === lang ? colors.lime : colors.onNavyMuted}
                style={{ paddingHorizontal: 8, paddingVertical: 6 }}
              >
                {l.toUpperCase()}
              </Text>
            ))}
          </View>
        </View>

        <View style={{ gap: 14 }}>
          <Text weight="medium" size={14} color={colors.lime}>
            {t.nav.tagline}
          </Text>
          <Text weight="bold" size={34} color={colors.white} accessibilityRole="header" style={{ lineHeight: 46 }}>
            {t.app.welcome.title}
          </Text>
          <Text size={16} color={colors.onNavy}>
            {t.app.welcome.subtitle}
          </Text>
        </View>

        <View style={{ gap: 12 }}>
          <Button label={t.app.welcome.register} onPress={() => router.push("/register")} />
          <Button label={t.app.welcome.login} variant="onNavy" onPress={() => router.push("/login")} />
          <View style={{ alignItems: "center", paddingTop: 6 }}>
            <LinkText label={t.app.welcome.browse} color={colors.onNavy} onPress={continueAsGuest} />
          </View>
        </View>
      </View>
    </View>
  );
}
