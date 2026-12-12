import { router } from "expo-router";
import { View } from "react-native";
import { useI18n } from "@/lib/i18n";
import { colors } from "@/lib/theme";
import { Button, Card, Text } from "./ui";

export function SignInPrompt() {
  const { t } = useI18n();
  return (
    <Card style={{ gap: 12, alignItems: "center", paddingVertical: 28 }}>
      <Text weight="bold" size={18}>
        {t.app.account.signedOutTitle}
      </Text>
      <Text center color={colors.slate}>
        {t.app.account.signedOutText}
      </Text>
      <View style={{ flexDirection: "row", gap: 10, alignSelf: "stretch" }}>
        <Button label={t.app.welcome.login} variant="navy" style={{ flex: 1 }} onPress={() => router.push("/login")} />
        <Button label={t.app.welcome.register} style={{ flex: 1 }} onPress={() => router.push("/register")} />
      </View>
    </Card>
  );
}
