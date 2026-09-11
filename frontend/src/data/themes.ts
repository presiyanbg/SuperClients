export type ThemeName =
  | "pink"
  | "blue"
  | "brown"
  | "black"
  | "white"
  | "green"
  | "purple"
  | "orange"
  | "teal"
  | "yellow";

export type ThemePreset = {
  name: ThemeName;
  label: string;
  /** Preview swatches (CSS colors) matching the theme's client-card palette. */
  swatches: string[];
  /** Number of card shades in this theme's palette (3–4). */
  paintCount: number;
};

export const themePresets: ThemePreset[] = [
  {
    name: "pink",
    label: "Pink",
    swatches: [
      "oklch(0.72 0.15 8)",
      "oklch(0.84 0.1 350)",
      "oklch(0.62 0.16 15)",
      "oklch(0.93 0.05 20)",
    ],
    paintCount: 4,
  },
  {
    name: "blue",
    label: "Blue",
    swatches: [
      "oklch(0.42 0.11 255)",
      "oklch(0.78 0.1 235)",
      "oklch(0.58 0.06 250)",
      "oklch(0.9 0.05 235)",
    ],
    paintCount: 4,
  },
  {
    name: "brown",
    label: "Brown",
    swatches: [
      "oklch(0.62 0.13 45)",
      "oklch(0.79 0.08 70)",
      "oklch(0.42 0.06 50)",
      "oklch(0.92 0.04 75)",
    ],
    paintCount: 4,
  },
  {
    name: "black",
    label: "Black",
    swatches: [
      "oklch(0.26 0.01 260)",
      "oklch(0.42 0.012 260)",
      "oklch(0.62 0.012 260)",
      "oklch(0.82 0.008 260)",
    ],
    paintCount: 4,
  },
  {
    name: "white",
    label: "White",
    swatches: [
      "oklch(0.99 0.002 250)",
      "oklch(0.94 0.004 250)",
      "oklch(0.87 0.006 250)",
    ],
    paintCount: 3,
  },
  {
    name: "green",
    label: "Green",
    swatches: ["oklch(0.48 0.1 155)", "oklch(0.72 0.1 145)", "oklch(0.62 0.09 165)", "oklch(0.88 0.06 150)"],
    paintCount: 4,
  },
  {
    name: "purple",
    label: "Purple",
    swatches: ["oklch(0.45 0.16 300)", "oklch(0.7 0.13 310)", "oklch(0.58 0.15 285)", "oklch(0.88 0.07 305)"],
    paintCount: 4,
  },
  {
    name: "orange",
    label: "Orange",
    swatches: ["oklch(0.58 0.16 45)", "oklch(0.77 0.13 65)", "oklch(0.68 0.16 35)", "oklch(0.91 0.08 75)"],
    paintCount: 4,
  },
  {
    name: "teal",
    label: "Teal",
    swatches: ["oklch(0.42 0.09 205)", "oklch(0.7 0.1 195)", "oklch(0.56 0.1 215)", "oklch(0.87 0.06 200)"],
    paintCount: 4,
  },
  {
    name: "yellow",
    label: "Yellow",
    swatches: ["oklch(0.62 0.14 85)", "oklch(0.82 0.13 95)", "oklch(0.72 0.15 75)", "oklch(0.93 0.08 100)"],
    paintCount: 4,
  },
];

export const defaultTheme: ThemeName = "pink";

export function getPreset(name: ThemeName): ThemePreset {
  return themePresets.find((t) => t.name === name) ?? themePresets[0]!;
}

/**
 * Card colors are ALWAYS derived from the active theme's palette by list
 * position — clients never carry their own colour.
 */
export const paintClassSets = [
  { bg: "bg-paint-1", text: "text-paint-1-foreground" },
  { bg: "bg-paint-2", text: "text-paint-2-foreground" },
  { bg: "bg-paint-3", text: "text-paint-3-foreground" },
  { bg: "bg-paint-4", text: "text-paint-4-foreground" },
] as const;

export function paintForIndex(index: number, theme: ThemeName) {
  const count = getPreset(theme).paintCount;
  const safe = ((index % count) + count) % count;
  return paintClassSets[safe]!;
}
