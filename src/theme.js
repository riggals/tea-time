import { Platform } from "react-native";

// Option A · Sunlit Morning palette: warm buttercup-porcelain ground, crisp
// white cards, sunny honey header wash, bright lagoon teal, soft seafoam
// accents, and cheerful sky / rose / meadow T·E·A tints.
// Every text/label/placeholder color used in the UI clears WCAG AA (4.5:1)
// against the backgrounds it sits on (white, porcelain, honey, seafoam and
// the T / E / A tints). The A green is never used as text on honey or
// seafoam (4.45 / 4.48 there); it is used on white, porcelain and Abg.
export const C = {
  steep: "#0B7874",          // bright lagoon teal — primary buttons, filled chips
  ink: "#0B7571",            // lagoon teal ink — headings & text on light / honey (4.87 on honey)
  porcelain: "#FFF8E8",      // warm buttercup-porcelain ground
  surface: "#FFFFFF",        // crisp white card
  seafoam: "#E3F5F2",        // soft seafoam tint (active tab pill, soft panels)
  calm: "#F1FAF7",           // softer calm seafoam card tint
  honey: "#FFF0C2",          // sunny buttercup header / hero wash
  line: "#EADBB7",           // warm buttercup border
  soft: "#54635C",           // 6.33:1 on white, 5.98:1 on porcelain
  placeholder: "#5A685F",    // 5.87:1 on white, 5.54:1 on porcelain
  locked: "#5A685F",         // 5.87:1 on white, 5.54:1 on porcelain
  onDark: "#FFFFFF",         // 5.31:1 on steep, 4.75:1 on dark input fill
  onDarkMuted: "#FFFFFF",    // 5.31:1 on steep, 4.75:1 on dark input fill
  onDarkPlaceholder: "#FFFFFF", // 5.31:1 on steep, 4.75:1 on dark input fill
  // Semantic T / E / A. Deep enough for white text AND text on white/porcelain/own tint.
  T: "#1472A0",              // sky blue (5.32 white / 5.03 porcelain / 4.81 Tbg)
  E: "#C23B5D",              // rose (5.15 white / 4.87 porcelain / 4.52 Ebg)
  A: "#1F7E4F",              // meadow green (5.05 white / 4.78 porcelain / 4.58 Abg)
  // Tinted card fills
  Tbg: "#EAF5FC",
  Ebg: "#FDECF0",
  Abg: "#E9F7EF",
  // Soft tints for fills, chips and the icon
  Tsoft: "#90CBEB",
  Esoft: "#F6B8C8",
  Asoft: "#A7DFBF",
  // Warm honey warning (5.56 on honey, 5.97 on porcelain, 6.31 on white)
  warn: "#865518",
  warnBg: "#FFF0C2",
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
