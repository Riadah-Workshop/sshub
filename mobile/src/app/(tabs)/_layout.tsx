import { Redirect } from "expo-router";
import { NativeTabs } from "expo-router/native-tabs";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { colors, font } from "@/lib/theme";
import { useTabSet } from "@/lib/tabs";

// Real system tab bars: UITabBar on iOS, Material bottom navigation on Android.
export default function TabsLayout() {
  const { t } = useI18n();
  const { status, guest } = useAuth();
  const tabs = useTabSet();
  if (status === "signedOut" && !guest) return <Redirect href="/welcome" />;

  return (
    <NativeTabs tintColor={colors.navy} labelStyle={{ fontFamily: font.medium, color: colors.slate }} minimizeBehavior="onScrollDown">
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>{t.app.tabs.home}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "house", selected: "house.fill" }} md="home" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="projects">
        <NativeTabs.Trigger.Label>{t.app.tabs.projects}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "square.grid.2x2", selected: "square.grid.2x2.fill" }} md="grid_view" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="saved" hidden={!tabs.saved}>
        <NativeTabs.Trigger.Label>{t.app.tabs.saved}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "bookmark", selected: "bookmark.fill" }} md="bookmark" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="manage" hidden={!tabs.manage}>
        <NativeTabs.Trigger.Label>{tabs.manage === "admin" ? t.app.tabs.review : t.app.tabs.mine}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={tabs.manage === "admin" ? { default: "checkmark.shield", selected: "checkmark.shield.fill" } : { default: "folder", selected: "folder.fill" }}
          md={tabs.manage === "admin" ? "verified_user" : "folder"}
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="account">
        <NativeTabs.Trigger.Label>{t.app.tabs.account}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "person.crop.circle", selected: "person.crop.circle.fill" }} md="account_circle" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
