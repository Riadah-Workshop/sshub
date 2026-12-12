import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { Logo } from "@/components/brand";
import { Button, LinkText, Text, tap } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { fmt } from "@/lib/constants";
import { useI18n } from "@/lib/i18n";
import { colors } from "@/lib/theme";

function FaceGlyph() {
  return (
    <Svg width={64} height={64} viewBox="0 0 64 64" fill="none" stroke={colors.lime} strokeWidth={3} strokeLinecap="round">
      <Path d="M8 20V12a4 4 0 0 1 4-4h8M44 8h8a4 4 0 0 1 4 4v8M56 44v8a4 4 0 0 1-4 4h-8M20 56h-8a4 4 0 0 1-4-4v-8" />
      <Circle cx={24} cy={26} r={1.5} fill={colors.lime} />
      <Circle cx={40} cy={26} r={1.5} fill={colors.lime} />
      <Path d="M32 26v10h-3M24 42c4 4 12 4 16 0" />
    </Svg>
  );
}

export default function Unlock() {
  const { t } = useI18n();
  const { unlock, forgetSavedLogin, biometric } = useAuth();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const started = useRef(false);
  const method = t.app.biometric[biometric.kind ?? "generic"];

  const run = async () => {
    setBusy(true);
    setFailed(false);
    const ok = await unlock();
    setBusy(false);
    if (ok) tap("success");
    else {
      tap("warning");
      setFailed(true);
    }
  };

  // Ask straight away on launch, once.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: colors.navy, padding: 28, justifyContent: "center", gap: 28 }}>
      <StatusBar style="light" />
      <View style={{ alignItems: "center", gap: 22 }}>
        <Logo width={120} light />
        <View style={{ width: 112, height: 112, borderRadius: 32, backgroundColor: "rgba(255,255,255,0.07)", alignItems: "center", justifyContent: "center" }}>
          <FaceGlyph />
        </View>
        <Text weight="bold" size={26} color={colors.white} center accessibilityRole="header">
          {t.app.unlock.title}
        </Text>
        <Text size={15} color={colors.onNavy} center>
          {failed ? t.app.unlock.failed : t.app.unlock.subtitle}
        </Text>
      </View>
      <View style={{ gap: 14 }}>
        <Button label={t.app.unlock.button} accessibilityHint={fmt(t.app.biometric.toggle, { method })} loading={busy} onPress={run} />
        <View style={{ alignItems: "center" }}>
          <LinkText label={t.app.unlock.usePassword} color={colors.onNavy} onPress={forgetSavedLogin} />
        </View>
      </View>
    </View>
  );
}
