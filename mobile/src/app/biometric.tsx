import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useToast } from "@/components/toast";
import { Button, Text, tap } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { fmt } from "@/lib/constants";
import { useI18n } from "@/lib/i18n";
import { colors } from "@/lib/theme";

// Sheet offered after a password log-in: keep the session behind Face ID / fingerprint.
export default function BiometricOffer() {
  const { t } = useI18n();
  const { biometric, setBiometric } = useAuth();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);
  const method = t.app.biometric[biometric.kind ?? "generic"];

  return (
    <View style={{ padding: 24, paddingBottom: insets.bottom + 24, gap: 16, backgroundColor: colors.white }}>
      <Text weight="bold" size={22} accessibilityRole="header">
        {t.app.biometric.offerTitle}
      </Text>
      <Text color={colors.slate}>{fmt(t.app.biometric.offerText, { method })}</Text>
      <Button
        label={fmt(t.app.biometric.enable, { method })}
        loading={busy}
        onPress={async () => {
          setBusy(true);
          const ok = await setBiometric(true);
          setBusy(false);
          if (ok) {
            tap("success");
            toast(t.app.common.done);
            router.back();
          }
        }}
      />
      <Button label={t.app.biometric.later} variant="ghost" onPress={() => router.back()} />
    </View>
  );
}
