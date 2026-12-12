import { Redirect, Tabs } from "expo-router";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { colors, font } from "@/lib/theme";
import { useTabSet } from "@/lib/tabs";

// Web has no system tab bar; this JS tab bar is only for development and automated tests.
export default function TabsLayoutWeb() {
  const { t } = useI18n();
  const { status, guest } = useAuth();
  const tabs = useTabSet();
  if (status === "signedOut" && !guest) return <Redirect href="/welcome" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.navy,
        tabBarInactiveTintColor: colors.slate,
        tabBarLabelStyle: { fontFamily: font.medium, fontSize: 12 },
        tabBarIcon: () => null,
        tabBarIconStyle: { display: "none" },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t.app.tabs.home }} />
      <Tabs.Screen name="projects" options={{ title: t.app.tabs.projects }} />
      <Tabs.Screen name="saved" options={{ title: t.app.tabs.saved, href: tabs.saved ? undefined : null }} />
      <Tabs.Screen name="manage" options={{ title: tabs.manage === "admin" ? t.app.tabs.review : t.app.tabs.mine, href: tabs.manage ? undefined : null }} />
      <Tabs.Screen name="account" options={{ title: t.app.tabs.account }} />
    </Tabs>
  );
}
