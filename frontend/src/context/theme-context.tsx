import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { defaultTheme, type ThemeName } from "@/data/themes";

export const THEME_STORAGE_KEY = "stickly-theme";
const themeNames: ThemeName[] = [
  "pink",
  "blue",
  "brown",
  "black",
  "white",
  "green",
  "purple",
  "orange",
  "teal",
  "yellow",
  "default",
  "high-contrast",
  "large-text",
];
const isThemeName = (value: string | null): value is ThemeName =>
  value !== null && themeNames.includes(value as ThemeName);

type ThemeContextValue = {
  theme: ThemeName;
  setTheme: (theme: ThemeName) => void;
};
const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeName>(defaultTheme);
  useLayoutEffect(() => {
    const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
    setThemeState(
      isThemeName(storedTheme)
        ? storedTheme
        : window.matchMedia("(prefers-contrast: more)").matches
          ? "high-contrast"
          : defaultTheme,
    );
  }, []);
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  const setTheme = useCallback((next: ThemeName) => {
    setThemeState(next);
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
  }, []);
  const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme]);
  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside ThemeProvider");
  return ctx;
}
