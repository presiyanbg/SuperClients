import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { defaultTheme, type ThemeName } from "@/data/themes";
import { useAuth, type User } from "@/context/auth-context";
import { updateUser } from "@/lib/api";
import { queryKeys } from "@/lib/query-cache";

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
  const { user, loading } = useAuth();
  const queryClient = useQueryClient();
  const [theme, setThemeState] = useState<ThemeName>(defaultTheme);
  const pendingThemeRef = useRef<ThemeName | null>(null);
  useLayoutEffect(() => {
    const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
    setThemeState(
      isThemeName(storedTheme)
        ? storedTheme
        : defaultTheme,
    );
  }, []);
  useLayoutEffect(() => {
    if (loading) return;

    const pendingTheme = pendingThemeRef.current;
    if (pendingTheme) {
      pendingThemeRef.current = null;
      if (user && user.theme !== pendingTheme) {
        const previousTheme = user.theme as ThemeName;
        queryClient.setQueryData<User | null>(queryKeys.user, (current) =>
          current ? { ...current, theme: pendingTheme } : current,
        );
        void updateUser({ theme: pendingTheme }).catch(() => {
          setThemeState(previousTheme);
          window.localStorage.setItem(THEME_STORAGE_KEY, previousTheme);
          queryClient.setQueryData<User | null>(queryKeys.user, (current) =>
            current ? { ...current, theme: previousTheme } : current,
          );
        });
      }
      return;
    }

    const userTheme = user?.theme ?? null;
    const nextTheme = isThemeName(userTheme)
      ? userTheme
      : defaultTheme;
    setThemeState(nextTheme);
    window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
  }, [loading, queryClient, user?.id, user?.theme]);
  useEffect(() => {
    const resetTheme = () => {
      setThemeState(defaultTheme);
      window.localStorage.setItem(THEME_STORAGE_KEY, defaultTheme);
    };
    window.addEventListener("stickly-theme-reset", resetTheme);
    return () => window.removeEventListener("stickly-theme-reset", resetTheme);
  }, []);
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  const setTheme = useCallback((next: ThemeName) => {
    const previousTheme = theme;
    setThemeState(next);
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
    if (!user) {
      pendingThemeRef.current = next;
      return;
    }

    queryClient.setQueryData<User | null>(queryKeys.user, (current) =>
      current ? { ...current, theme: next } : current,
    );
    void updateUser({ theme: next }).catch(() => {
      setThemeState(previousTheme);
      window.localStorage.setItem(THEME_STORAGE_KEY, previousTheme);
      queryClient.setQueryData<User | null>(queryKeys.user, (current) =>
        current ? { ...current, theme: previousTheme } : current,
      );
    });
  }, [queryClient, theme, user]);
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
