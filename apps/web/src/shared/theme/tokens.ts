export type ThemeMode = "dark" | "light";

export const DEFAULT_THEME: ThemeMode = "dark";

export const V2_TOKENS = {
  theme: {
    dark: {
      canvas: "#141416",
      surface: "#1d1d20",
      tint: "#222226",
      ink: "#f2f2f3",
      inkSecondary: "#8e8e93",
      accent: "#2997ff",
      accentSolid: "#0071e3",
      accentForeground: "#ffffff",
      destructive: "#ff453a",
      destructiveSolid: "#d12d24",
      destructiveForeground: "#ffffff",
      hairline: "rgba(255, 255, 255, 0.08)",
      hairlineStrong: "rgba(255, 255, 255, 0.14)",
      scrim: "rgba(0, 0, 0, 0.56)",
    },
    light: {
      canvas: "#ffffff",
      surface: "#f5f5f7",
      tint: "#f5f5f7",
      ink: "#181818",
      inkSecondary: "#6a6a6a",
      accent: "#005bb5",
      accentSolid: "#005bb5",
      accentForeground: "#ffffff",
      destructive: "#ff3b30",
      destructiveSolid: "#ff3b30",
      destructiveForeground: "#ffffff",
      hairline: "rgba(0, 0, 0, 0.08)",
      hairlineStrong: "rgba(0, 0, 0, 0.14)",
      scrim: "rgba(0, 0, 0, 0.32)",
    },
  },
  radii: {
    control: "8px",
    input: "12px",
    card: "16px",
    panel: "20px",
    dialog: "24px",
    sheet: "32px",
  },
  spacing: 4,
} as const;
