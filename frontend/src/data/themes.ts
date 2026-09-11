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
  /** Number of distinct client-card colours available in this theme. */
  paintCount: number;
};

export const clientPaintCount = 50;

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
    paintCount: clientPaintCount,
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
    paintCount: clientPaintCount,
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
    paintCount: clientPaintCount,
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
    paintCount: clientPaintCount,
  },
  {
    name: "white",
    label: "White",
    swatches: [
      "oklch(0.99 0.002 250)",
      "oklch(0.94 0.004 250)",
      "oklch(0.87 0.006 250)",
    ],
    paintCount: clientPaintCount,
  },
  {
    name: "green",
    label: "Green",
    swatches: [
      "oklch(0.48 0.1 155)",
      "oklch(0.72 0.1 145)",
      "oklch(0.62 0.09 165)",
      "oklch(0.88 0.06 150)",
    ],
    paintCount: clientPaintCount,
  },
  {
    name: "purple",
    label: "Purple",
    swatches: [
      "oklch(0.45 0.16 300)",
      "oklch(0.7 0.13 310)",
      "oklch(0.58 0.15 285)",
      "oklch(0.88 0.07 305)",
    ],
    paintCount: clientPaintCount,
  },
  {
    name: "orange",
    label: "Orange",
    swatches: [
      "oklch(0.58 0.16 45)",
      "oklch(0.77 0.13 65)",
      "oklch(0.68 0.16 35)",
      "oklch(0.91 0.08 75)",
    ],
    paintCount: clientPaintCount,
  },
  {
    name: "teal",
    label: "Teal",
    swatches: [
      "oklch(0.42 0.09 205)",
      "oklch(0.7 0.1 195)",
      "oklch(0.56 0.1 215)",
      "oklch(0.87 0.06 200)",
    ],
    paintCount: clientPaintCount,
  },
  {
    name: "yellow",
    label: "Yellow",
    swatches: [
      "oklch(0.62 0.14 85)",
      "oklch(0.82 0.13 95)",
      "oklch(0.72 0.15 75)",
      "oklch(0.93 0.08 100)",
    ],
    paintCount: clientPaintCount,
  },
];

export const defaultTheme: ThemeName = "pink";

export function getPreset(name: ThemeName): ThemePreset {
  return themePresets.find((t) => t.name === name) ?? themePresets[0]!;
}

const themePaintHues: Record<ThemeName, number> = {
  pink: 8,
  blue: 245,
  brown: 48,
  black: 260,
  white: 250,
  green: 155,
  purple: 300,
  orange: 45,
  teal: 205,
  yellow: 85,
};

/**
 * Each client receives one of 50 stable, theme-aware paint colours. The hue
 * advances by the golden angle so adjacent clients remain visually distinct.
 */
export function paintForIndex(index: number, theme: ThemeName) {
  const safe =
    ((index % clientPaintCount) + clientPaintCount) % clientPaintCount;
  const hue = (themePaintHues[theme] + safe * 137.508) % 360;
  const lightness = [0.58, 0.66, 0.74, 0.82, 0.7][safe % 5]!;
  const chroma = theme === "black" || theme === "white" ? 0.08 : 0.13;

  return {
    backgroundColor: `oklch(${lightness} ${chroma} ${hue})`,
    color: lightness >= 0.7 ? "oklch(0.25 0.03 260)" : "oklch(0.98 0.01 260)",
  };
}
