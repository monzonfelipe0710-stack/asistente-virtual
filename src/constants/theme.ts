import { AtkinsonHyperlegibleNext_400Regular } from "@expo-google-fonts/atkinson-hyperlegible-next/400Regular";
import { AtkinsonHyperlegibleNext_500Medium } from "@expo-google-fonts/atkinson-hyperlegible-next/500Medium";
import { AtkinsonHyperlegibleNext_700Bold } from "@expo-google-fonts/atkinson-hyperlegible-next/700Bold";
import { Figtree_400Regular } from "@expo-google-fonts/figtree/400Regular";
import { Figtree_500Medium } from "@expo-google-fonts/figtree/500Medium";
import { Figtree_600SemiBold } from "@expo-google-fonts/figtree/600SemiBold";
import { Figtree_700Bold } from "@expo-google-fonts/figtree/700Bold";
import { IBMPlexMono_500Medium } from "@expo-google-fonts/ibm-plex-mono/500Medium";

export const Fonts = {
  regular: "Figtree_400Regular",
  medium: "Figtree_500Medium",
  semibold: "Figtree_600SemiBold",
  bold: "Figtree_700Bold",
  mono: "IBMPlexMono_500Medium",
  legible: "AtkinsonHyperlegibleNext_400Regular",
  legibleMedium: "AtkinsonHyperlegibleNext_500Medium",
  legibleNegrita: "AtkinsonHyperlegibleNext_700Bold",
} as const;

export const ArchivosDeFuentes = {
  Figtree_400Regular,
  Figtree_500Medium,
  Figtree_600SemiBold,
  Figtree_700Bold,
  IBMPlexMono_500Medium,
  AtkinsonHyperlegibleNext_400Regular,
  AtkinsonHyperlegibleNext_500Medium,
  AtkinsonHyperlegibleNext_700Bold,
};

export const SombraDeMenu = {
  shadowColor: "#000",
  shadowOffset: { width: 0, height: 8 },
  shadowOpacity: 0.28,
  shadowRadius: 24,
  elevation: 12,
} as const;

export const Weight = {
  normal: "400",
  medium: "500",
  semibold: "600",
  bold: "700",
} as const;

export const Type = {
  pageTitle: { fontSize: 28, lineHeight: 34, fontWeight: Weight.bold, letterSpacing: -0.3 },
  lead: { fontSize: 17, lineHeight: 24, fontWeight: Weight.normal },
  cardTitle: { fontSize: 20, lineHeight: 25, fontWeight: Weight.bold },
  sheetTitle: { fontSize: 22, lineHeight: 28, fontWeight: Weight.bold },
  figure: { fontSize: 36, lineHeight: 40, fontWeight: Weight.bold, letterSpacing: -0.5 },
  rowTitle: { fontSize: 17, lineHeight: 22, fontWeight: Weight.semibold },
  body: { fontSize: 17, lineHeight: 24, fontWeight: Weight.normal },
  bodyStrong: { fontSize: 17, lineHeight: 24, fontWeight: Weight.semibold },
  label: { fontSize: 15, lineHeight: 20, fontWeight: Weight.medium },
  meta: { fontSize: 15, lineHeight: 21, fontWeight: Weight.normal },
  metaStrong: { fontSize: 15, lineHeight: 21, fontWeight: Weight.medium },
  mono: { fontSize: 14, lineHeight: 19, fontFamily: Fonts.mono },
  overline: { fontSize: 14, lineHeight: 18, fontWeight: Weight.semibold },
} as const;

export const Spacing = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
} as const;

export const Radius = {
  sm: 8,
  lg: 12,
  xl: 16,
  button: 18,
  "2xl": 20,
  "3xl": 28,
  full: 999,
} as const;

export const Size = {
  header: 56,
  touch: 48,
  input: 56,
  button: 56,
  buttonCompact: 48,
  composer: 56,
  drawer: 320,
} as const;

export const Motion = {
  duration: 240,
  sheet: 340,
  bezier: [0.22, 1, 0.36, 1] as const,
} as const;

export const Shadows = {
  sm: {
    shadowColor: "#0E1116",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 1,
  },
  sheet: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.3,
    shadowRadius: 32,
    elevation: 16,
  },
} as const;
