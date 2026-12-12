import { useEffect, useState, type ReactNode } from "react";
import { Animated, RefreshControl, ScrollView, View, type ScrollViewProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ApiError } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { colors, radius } from "@/lib/theme";
import { Button, Text } from "./ui";

// Scrollable page with brand background, safe-area padding and pull to refresh.
export function Screen({
  children,
  onRefresh,
  refreshing = false,
  header,
  padTop = true,
  ...rest
}: ScrollViewProps & { onRefresh?: () => void; refreshing?: boolean; header?: ReactNode; padTop?: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.navy} colors={[colors.navy]} /> : undefined}
      contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
      {...rest}
    >
      {header}
      <View style={{ paddingHorizontal: 20, paddingTop: padTop ? (header ? 20 : insets.top + 16) : 0, gap: 16 }}>{children}</View>
    </ScrollView>
  );
}

export function PageHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 12, marginBottom: 4 }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text weight="bold" size={30} accessibilityRole="header" style={{ lineHeight: 40 }}>
          {title}
        </Text>
        {subtitle ? (
          <Text size={14} color={colors.slate}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}

export function Skeleton({ height = 160, count = 3 }: { height?: number; count?: number }) {
  const { t } = useI18n();
  const [pulse] = useState(() => new Animated.Value(0.55));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.55, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return (
    <View accessible accessibilityLabel={t.app.common.loading} style={{ gap: 14 }}>
      {Array.from({ length: count }, (_, i) => (
        <Animated.View key={i} style={{ height, borderRadius: radius.lg, backgroundColor: colors.mist, opacity: pulse }} />
      ))}
    </View>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { t } = useI18n();
  const code = error instanceof ApiError ? error.code : "generic";
  const msg = code === "offline" ? t.app.common.offline : (t.auth.errors as Record<string, string>)[code] ?? t.auth.errors.generic;
  return (
    <View style={{ alignItems: "center", gap: 14, paddingVertical: 40 }}>
      <Text center color={colors.slate}>
        {msg}
      </Text>
      <Button label={t.app.common.retry} variant="outline" small onPress={onRetry} />
    </View>
  );
}

export function EmptyState({ text, action }: { text: string; action?: ReactNode }) {
  return (
    <View style={{ alignItems: "center", gap: 14, paddingVertical: 28, paddingHorizontal: 12, borderRadius: radius.lg, borderWidth: 1, borderStyle: "dashed", borderColor: colors.line }}>
      <Text center color={colors.slate}>
        {text}
      </Text>
      {action}
    </View>
  );
}
