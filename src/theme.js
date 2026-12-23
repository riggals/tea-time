import { Platform } from "react-native";

// Cheerful, calm palette: sunlit warm-linen ground, airy warm-white cards,
// welcoming lagoon teal, and bright sky / rose-coral / meadow T·E·A accents.
// Every text/label/placeholder color clears WCAG AA (4.5:1) against surface
// (#FFFDF8), porcelain (#FBF6EA), seafoam (#F1F8F5) and white on filled
// buttons/chips. Dark-surface secondary colors clear 4.5:1 on #1E6B68 and on
// the slightly lighter dark input fill.
export const C = {
  steep: "#1E6B68",          // calm lagoon teal — ink, primary buttons, dark surfaces
  porcelain: "#FBF6EA",      // sunlit warm-linen ground
  surface: "#FFFDF8",        // airy warm-white card
  seafoam: "#F1F8F5",        // calm seafoam tint (soft panels)
  honey: "#FFF3D6",          // gentle sunny buttercup tint (soft highlights)
  line: "#E6DDC9",           // warm linen hairline
  soft: "#55645C",           // 6.14:1 on surface, 5.79:1 on porcelain
  placeholder: "#5A685F",    // 5.77:1 on surface, 5.44:1 on porcelain
  locked: "#5A685F",         // 5.77:1 on surface, 5.44:1 on porcelain
  onDark: "#FFFDF8",         // 6.15:1 on steep
  onDarkMuted: "#E6F2EE",    // 5.45:1 on steep, 4.76:1 on dark input fill
  onDarkPlaceholder: "#E6F2EE", // 5.45:1 on steep, 4.76:1 on dark input fill
  // Semantic T / E / A. Deep enough for white text AND surface/porcelain text.
  T: "#1D6A8A",              // bright calm cerulean (5.93 surface / 5.59 porcelain / 6.03 white)
  E: "#B23A5B",              // warm rose-coral (5.66 surface / 5.34 porcelain / 5.75 white)
  A: "#2B7A4B",              // fresh meadow green (5.18 surface / 4.88 porcelain / 5.27 white)
  // Lighter tints for fills, chips and the icon
  Tsoft: "#8FC3E0",
  Esoft: "#F2AEBB",
  Asoft: "#A9D8AE",
  // Warm honey warning (passes AA on surface & porcelain)
  warn: "#8A5A1E",
  warnBg: "#FFF3D6",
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
  E: { key: "E", label: "Emotions", color: C.E, word: "The emotions underneath" },
  A: { key: "A", label: "Actions", color: C.A, word: "What actions I'll take" },
};
