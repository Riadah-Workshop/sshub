import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radius, shadow } from "@/lib/theme";
import { Text } from "./ui";

// Short confirmation that slides up from the bottom ("Saved", "Sent").
const Ctx = createContext<(msg: string, tone?: "ok" | "error") => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const [msg, setMsg] = useState<{ text: string; tone: "ok" | "error" } | null>(null);
  const [anim] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback(
    (text: string, tone: "ok" | "error" = "ok") => {
      setMsg({ text, tone });
      AccessibilityInfo.announceForAccessibility(text);
      if (timer.current) clearTimeout(timer.current);
      Animated.spring(anim, { toValue: 1, useNativeDriver: true, friction: 8 }).start();
      timer.current = setTimeout(() => Animated.timing(anim, { toValue: 0, duration: 200, useNativeDriver: true }).start(), 2400);
    },
    [anim],
  );

  return (
    <Ctx.Provider value={show}>
      {children}
      {msg ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: 20,
            right: 20,
            bottom: insets.bottom + 90,
            opacity: anim,
            transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
          }}
        >
          <View
            style={{
              alignSelf: "center",
              backgroundColor: msg.tone === "ok" ? colors.navyDeep : colors.danger,
              borderRadius: radius.pill,
              paddingHorizontal: 18,
              paddingVertical: 10,
              flexDirection: "row",
              gap: 8,
              alignItems: "center",
              ...shadow.lifted,
            }}
          >
            <Text weight="bold" color={msg.tone === "ok" ? colors.lime : colors.white}>
              {msg.tone === "ok" ? "✓" : "!"}
            </Text>
            <Text weight="medium" size={14} color={colors.white}>
              {msg.text}
            </Text>
          </View>
        </Animated.View>
      ) : null}
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);
