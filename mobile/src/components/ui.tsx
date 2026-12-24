import * as Haptics from "expo-haptics";
import { forwardRef, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  Text as RNText,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputInstance,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { useI18n } from "@/lib/i18n";
import { colors, font, radius, shadow, type FontWeight } from "@/lib/theme";

export function tap(style: "light" | "medium" | "success" | "warning" = "light") {
  if (Platform.OS === "web") return;
  if (style === "success") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  else if (style === "warning") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  else Haptics.impactAsync(style === "medium" ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
}

// ---------- Text ----------

type TProps = TextProps & {
  weight?: FontWeight;
  size?: number;
  color?: string;
  center?: boolean;
  style?: StyleProp<TextStyle>;
};

export function Text({ weight = "regular", size = 15, color = colors.ink, center, style, ...rest }: TProps) {
  return (
    <RNText
      {...rest}
      style={[
        {
          fontFamily: font[weight],
          fontSize: size,
          lineHeight: Math.round(size * 1.55),
          color,
          textAlign: center ? "center" : "auto",
          writingDirection: "auto",
        },
        style,
      ]}
    />
  );
}

export function Title({ children, size = 24, color = colors.ink, style }: { children: ReactNode; size?: number; color?: string; style?: StyleProp<TextStyle> }) {
  return (
    <Text weight="bold" size={size} color={color} accessibilityRole="header" style={[{ lineHeight: Math.round(size * 1.35) }, style]}>
      {children}
    </Text>
  );
}

// ---------- Button ----------

type Variant = "lime" | "navy" | "outline" | "ghost" | "danger" | "onNavy";
const VARIANTS: Record<Variant, { bg: string; fg: string; border?: string }> = {
  lime: { bg: colors.lime, fg: colors.navyDeep },
  navy: { bg: colors.navy, fg: colors.white },
  outline: { bg: colors.white, fg: colors.navy, border: colors.line },
  ghost: { bg: "transparent", fg: colors.navy },
  danger: { bg: colors.dangerTint, fg: colors.danger },
  onNavy: { bg: "rgba(255,255,255,0.1)", fg: colors.white, border: "rgba(255,255,255,0.22)" },
};

type BtnProps = Omit<PressableProps, "children" | "style"> & {
  label: string;
  variant?: Variant;
  loading?: boolean;
  icon?: ReactNode;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, variant = "lime", loading, icon, small, disabled, onPress, style, ...rest }: BtnProps) {
  const v = VARIANTS[variant];
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      disabled={off}
      onPress={(e) => {
        tap();
        onPress?.(e);
      }}
      style={({ pressed }) => [
        {
          minHeight: small ? 40 : 52,
          paddingHorizontal: small ? 14 : 20,
          borderRadius: radius.md,
          backgroundColor: v.bg,
          borderWidth: v.border ? 1 : 0,
          borderColor: v.border,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          opacity: off && !loading ? 0.5 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        style,
      ]}
      {...rest}
    >
      {loading ? <ActivityIndicator color={v.fg} /> : icon}
      <Text weight="semibold" size={small ? 14 : 16} color={v.fg}>
        {label}
      </Text>
    </Pressable>
  );
}

// ---------- Inputs ----------

// `error`: true marks the field red; a string also shows that message under it (in place of the hint).
type FieldProps = TextInputProps & { label: string; hint?: string; error?: boolean | string; optional?: boolean };

export const Field = forwardRef<TextInputInstance, FieldProps>(function Field({ label, hint, error, optional, style, multiline, ...rest }, ref) {
  const { t, rtl } = useI18n();
  const [focus, setFocus] = useState(false);
  // Password fields get a Show / Hide button. Passwords are typed left to right in every language.
  const secret = !!rest.secureTextEntry;
  const [reveal, setReveal] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Text weight="medium" size={14} color={error ? colors.danger : colors.slate2}>
        {label}
        {optional ? <Text size={13} color={colors.slate}>{`  (${t.app.common.optional})`}</Text> : null}
      </Text>
      <View>
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          placeholderTextColor="#8A93AA"
          multiline={multiline}
          onFocus={(e) => {
            setFocus(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocus(false);
            rest.onBlur?.(e);
          }}
          style={[
            {
              minHeight: multiline ? 110 : 52,
              borderRadius: radius.md,
              borderWidth: focus ? 2 : 1,
              borderColor: error ? colors.danger : focus ? colors.navy : colors.line,
              backgroundColor: colors.white,
              paddingHorizontal: focus ? 13 : 14,
              paddingTop: multiline ? 12 : 0,
              fontFamily: font.regular,
              fontSize: 16,
              color: colors.ink,
              textAlign: rtl ? "right" : "left",
              textAlignVertical: multiline ? "top" : "center",
            },
            secret && { paddingEnd: 76 },
            style,
          ]}
          {...rest}
          secureTextEntry={secret && !reveal}
        />
        {secret ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${reveal ? t.auth.hidePassword : t.auth.showPassword}: ${label}`}
            hitSlop={6}
            onPress={() => setReveal((r) => !r)}
            style={{ position: "absolute", end: 4, top: 0, bottom: 0, justifyContent: "center", paddingHorizontal: 12 }}
          >
            <Text weight="semibold" size={14} color={colors.navy}>
              {reveal ? t.auth.hidePassword : t.auth.showPassword}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {typeof error === "string" ? (
        <Text size={13} color={colors.danger} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : hint ? (
        <Text size={13} color={colors.slate}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
});

export function Chip({ label, selected, onPress, tone = "navy" }: { label: string; selected?: boolean; onPress?: () => void; tone?: "navy" | "lime" }) {
  const on = tone === "lime" ? { bg: colors.lime, fg: colors.navyDeep, bd: colors.limeDeep } : { bg: colors.navy, fg: colors.white, bd: colors.navy };
  return (
    <Pressable
      accessibilityRole={onPress ? "checkbox" : undefined}
      accessibilityState={onPress ? { checked: !!selected } : undefined}
      onPress={
        onPress &&
        (() => {
          tap();
          onPress();
        })
      }
      hitSlop={4}
      style={({ pressed }) => ({
        paddingHorizontal: 14,
        minHeight: 38,
        justifyContent: "center",
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: selected ? on.bd : colors.line,
        backgroundColor: selected ? on.bg : colors.white,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <Text weight={selected ? "semibold" : "regular"} size={14} color={selected ? on.fg : colors.slate2}>
        {label}
      </Text>
    </Pressable>
  );
}

export function ChipGroup<T extends string>({
  options,
  value,
  onChange,
  label,
  multi,
  hint,
  error,
}: {
  options: readonly { value: T; label: string }[];
  value: T[] | T | null;
  onChange: (v: T[] | T) => void;
  label?: string;
  multi?: boolean;
  hint?: string;
  error?: string;
}) {
  const selected = (v: T) => (Array.isArray(value) ? value.includes(v) : value === v);
  return (
    <View style={{ gap: 8 }} accessibilityRole={multi ? undefined : "radiogroup"}>
      {label ? (
        <Text weight="medium" size={14} color={error ? colors.danger : colors.slate2}>
          {label}
        </Text>
      ) : null}
      {error ? (
        <Text size={13} color={colors.danger} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {options.map((o) => (
          <Chip
            key={o.value}
            label={o.label}
            selected={selected(o.value)}
            onPress={() => {
              if (!multi) return onChange(o.value);
              const cur = Array.isArray(value) ? value : [];
              onChange(cur.includes(o.value) ? cur.filter((x) => x !== o.value) : [...cur, o.value]);
            }}
          />
        ))}
      </View>
      {hint ? (
        <Text size={13} color={colors.slate}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

export function Check({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: value }}
      onPress={() => {
        tap();
        onChange(!value);
      }}
      style={{ flexDirection: "row", gap: 12, alignItems: "flex-start", paddingVertical: 6 }}
    >
      <View
        style={{
          width: 24,
          height: 24,
          marginTop: 2,
          borderRadius: 7,
          borderWidth: value ? 0 : 1.5,
          borderColor: colors.line,
          backgroundColor: value ? colors.navy : colors.white,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {value ? <Text weight="bold" size={14} color={colors.lime} style={{ lineHeight: 18 }}>✓</Text> : null}
      </View>
      <Text size={14} color={colors.ink} style={{ flex: 1 }}>
        {label}
      </Text>
    </Pressable>
  );
}

// ---------- Surfaces ----------

export function Card({ children, style, onPress, padded = true }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; padded?: boolean }) {
  const base: ViewStyle = {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line2,
    padding: padded ? 18 : 0,
    ...shadow.card,
  };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [base, { transform: [{ scale: pressed ? 0.985 : 1 }] }, style]}
    >
      {children}
    </Pressable>
  );
}

export function Notice({ children, tone = "info", action }: { children: ReactNode; tone?: "info" | "warn" | "ok" | "danger"; action?: ReactNode }) {
  const map = {
    info: { bg: colors.mist, fg: colors.navy, bar: colors.navy },
    warn: { bg: colors.warnTint, fg: colors.warn, bar: "#D9A13B" },
    ok: { bg: colors.okTint, fg: colors.ok, bar: "#3E9A4F" },
    danger: { bg: colors.dangerTint, fg: colors.danger, bar: colors.danger },
  }[tone];
  return (
    <View
      accessibilityRole={tone === "danger" ? "alert" : undefined}
      style={{ backgroundColor: map.bg, borderRadius: radius.md, padding: 14, borderStartWidth: 4, borderStartColor: map.bar, gap: 10 }}
    >
      <Text size={14} color={map.fg}>
        {children}
      </Text>
      {action}
    </View>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 8 }}>
      <Text weight="bold" size={18} accessibilityRole="header">
        {children}
      </Text>
      {action}
    </View>
  );
}

export function LinkText({ label, onPress, color = colors.navy }: { label: string; onPress: () => void; color?: string }) {
  return (
    <Pressable accessibilityRole="link" hitSlop={10} onPress={onPress}>
      <Text weight="semibold" size={14} color={color} style={{ textDecorationLine: "underline" }}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Divider() {
  return <View style={{ height: 1, backgroundColor: colors.line2, marginVertical: 4 }} />;
}

export function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12, paddingVertical: 10 }}>
      <Text size={14} color={colors.slate}>
        {label}
      </Text>
      <Text weight="semibold" size={14} style={{ flexShrink: 1, textAlign: "right" }}>
        {value}
      </Text>
    </View>
  );
}
