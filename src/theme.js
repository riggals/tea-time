import { Platform } from "react-native";

// Palette tuned so every text/label/placeholder color clears WCAG AA (4.5:1)
// against both surface (#FAFBF8) and porcelain (#EDF1EC), and against white on
// filled buttons/chips. Dark-surface secondary colors clear 4.5:1 on #33544F.
export const C = {
  steep: "#33544F",          // soft deep teal — ink, dark surfaces
  porcelain: "#EDF1EC",      // pale mist ground
  surface: "#FAFBF8",        // card
  line: "#D6DED6",
  soft: "#55635B",           // 6.09:1 on surface, 5.54:1 on porcelain
  placeholder: "#5E6B62",    // 5.38:1 on surface, 4.90:1 on porcelain
  locked: "#5F6D64",         // 5.24:1 on surface, 4.77:1 on porcelain
  onDark: "#EDF1EC",         // 7.29:1 on steep
  onDarkMuted: "#C2CDC8",    // 5.06:1 on steep
  onDarkPlaceholder: "#B9C5C0", // 4.68:1 on steep
  // Semantic T / E / A. Deep enough for white text AND surface/porcelain text.
  T: "#476986",              // dusty slate blue (5.57 surface / 5.06 porcelain / 5.78 white)
  E: "#875365",              // muted mauve rose (5.85 surface / 5.32 porcelain / 6.08 white)
  A: "#506D4D",              // soft sage green (5.56 surface / 5.06 porcelain / 5.78 white)
  // Lighter tints for fills, chips and the icon
  Tsoft: "#7FA3C0",
  Esoft: "#D2A0AC",
  Asoft: "#A9C29C",
  // Calm warning tint (passes AA on surface & porcelain)
  warn: "#85602B",
  warnBg: "#F7F1E6",
};

export const MONO = Platform.select({
  ios: "Menlo",
  android: "monospace",
  default: "monospace",
});

export const SANS = Platform.select({
  ios: "System",
  android: "sans-serif",
  default: "System",
});

export const PHASE = {
  T: { key: "T", label: "Thoughts", color: C.T, word: "What I've been thinking" },
  E: { key: "E", label: "Emotions", color: C.E, word: "What I'm feeling" },
  A: { key: "A", label: "Actions", color: C.A, word: "What I'm asking for" },
};
