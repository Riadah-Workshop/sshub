// SShub brand tokens (same values as the website).
export const colors = {
  navy: "#021D57",
  navyDeep: "#01123A",
  navySoft: "#0B2A6B",
  lime: "#B7E236",
  limeDeep: "#9DC21F",
  limeTint: "#F1F8DC",
  limeInk: "#2E4300",
  paper: "#F3F5F9",
  white: "#FFFFFF",
  ink: "#0E1730",
  slate: "#4A5470",
  slate2: "#3A4560",
  line: "#DCE1EC",
  line2: "#E8EBF2",
  mist: "#EEF1F9",
  onNavy: "#D3DAEE",
  onNavyMuted: "#9FB0D8",
  ok: "#1E5A2A",
  okTint: "#E5F4E4",
  warn: "#7A4B08",
  warnTint: "#FBF1DF",
  danger: "#8A1F1F",
  dangerTint: "#FBEBEB",
  ideaTint: "#E7F1FB",
  idea: "#1F4E79",
  earlyTint: "#EFEDFF",
  early: "#473C8F",
} as const;

export const radius = { sm: 10, md: 14, lg: 20, xl: 26, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;

// Readex Pro is loaded per weight (see app/_layout.tsx); pick the family by weight.
export const font = {
  light: "ReadexPro_300Light",
  regular: "ReadexPro_400Regular",
  medium: "ReadexPro_500Medium",
  semibold: "ReadexPro_600SemiBold",
  bold: "ReadexPro_700Bold",
} as const;
export type FontWeight = keyof typeof font;

export const shadow = {
  card: {
    shadowColor: "#021D57",
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  lifted: {
    shadowColor: "#021D57",
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 8,
  },
} as const;
