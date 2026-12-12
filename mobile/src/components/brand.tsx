import { Image } from "expo-image";
import { useQuery } from "@tanstack/react-query";
import { View, type ViewStyle } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from "react-native-svg";
import logoDark from "@/assets/images/sshub-logo.png";
import logoLight from "@/assets/images/sshub-logo-light.png";
import { api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { colors } from "@/lib/theme";

// The SShub wordmark. `light` is white + lime for navy backgrounds.
export function Logo({ width = 120, light }: { width?: number; light?: boolean }) {
  return (
    <Image
      source={light ? logoLight : logoDark}
      alt="SShub"
      style={{ width, height: (width * 210) / 760 }}
      contentFit="contain"
      accessibilityLabel="SShub"
    />
  );
}

// ---- Flag of the Syrian Arab Republic as a wavy ribbon (same shape as the website). ----

function edge(y: number, a = 14) {
  return `C240 ${y - a} 480 ${y + a} 720 ${y} C960 ${y - a} 1200 ${y - a} 1440 ${y}`;
}
function reverseEdge(y: number, a = 14) {
  return `C1200 ${y - a} 960 ${y - a} 720 ${y} C480 ${y + a} 240 ${y - a} 0 ${y}`;
}
const band = (y0: number, y1: number) => `M0 ${y0} ${edge(y0)} L1440 ${y1} ${reverseEdge(y1)} Z`;
const STAR = "M12 2.5l2.47 6.1 6.53.38-5.04 4.17 1.64 6.35L12 15.9l-5.6 3.6 1.64-6.35L3 8.98l6.53-.38z";

export function useSettings() {
  return useQuery({
    queryKey: ["settings"],
    queryFn: () => api<{ settings: { flagBanner: boolean; visitorTour: boolean; accountGuide: boolean } }>("/settings"),
    staleTime: 10 * 60_000,
  });
}

// Shown at the end of long screens. Admins switch it off from the Review tab (or the website).
export function FlagRibbon({ style }: { style?: ViewStyle }) {
  const { t } = useI18n();
  const { data } = useSettings();
  if (data && !data.settings.flagBanner) return null;
  if (!data) return null;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={t.flag.label} style={[{ height: 64, marginHorizontal: -20, marginTop: 12 }, style]}>
      <Svg width="100%" height="100%" viewBox="0 0 1440 96" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="sheen" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#fff" stopOpacity="0" />
            <Stop offset="0.3" stopColor="#000" stopOpacity="0.1" />
            <Stop offset="0.5" stopColor="#fff" stopOpacity="0.14" />
            <Stop offset="0.7" stopColor="#000" stopOpacity="0.1" />
            <Stop offset="1" stopColor="#fff" stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Path fill="#007A3D" d={band(12, 36)} />
        <Path fill="#FFFFFF" d={band(36, 60)} />
        <Path fill="#000000" d={band(60, 84)} />
        <Path fill="url(#sheen)" d={band(12, 84)} />
      </Svg>
      <View style={{ position: "absolute", top: 26, left: 0, right: 0, flexDirection: "row", justifyContent: "center", gap: 18 }}>
        {[0, 1, 2].map((i) => (
          <Svg key={i} width={11} height={11} viewBox="0 0 24 24">
            <Path fill="#CE1126" d={STAR} />
          </Svg>
        ))}
      </View>
    </View>
  );
}

// Arcs from diaspora cities (left/top) to points inside Syria: the website's hero motif, simplified.
export function HeroArcs({ height = 180, top }: { height?: number; top?: number }) {
  const from = [
    [30, 40],
    [70, 120],
    [20, 160],
    [110, 20],
  ];
  const to = [
    [300, 70],
    [330, 110],
    [290, 140],
    [340, 150],
  ];
  return (
    <View pointerEvents="none" style={[{ position: "absolute", left: 0, right: 0, height, opacity: 0.9 }, top != null ? { top } : { bottom: 0 }]}>
      <Svg width="100%" height="100%" viewBox="0 0 380 180" preserveAspectRatio="xMidYMid slice">
        {from.map(([x1, y1], i) => {
          const [x2, y2] = to[i];
          const cx = (x1 + x2) / 2;
          const cy = Math.min(y1, y2) - 60;
          return <Path key={i} d={`M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}`} stroke={colors.lime} strokeOpacity={0.35} strokeWidth={1.4} strokeDasharray="3 5" fill="none" />;
        })}
        {from.map(([x, y], i) => (
          <Circle key={`a${i}`} cx={x} cy={y} r={3} fill={colors.onNavyMuted} />
        ))}
        {to.map(([x, y], i) => (
          <Circle key={`b${i}`} cx={x} cy={y} r={4.5} fill={colors.lime} />
        ))}
      </Svg>
    </View>
  );
}
