import { Check } from "lucide-react";
import { useTheme } from "@/context/theme-context";
import { accessibilityThemePresets, themePresets } from "@/data/themes";
import { cn } from "@/lib/utils";

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  return (
    <div
      role="radiogroup"
      aria-label="Color theme"
      className="mt-4 grid gap-3 sm:grid-cols-2"
    >
      {themePresets.map((preset) => (
        <button
          key={preset.name}
          type="button"
          role="radio"
          aria-checked={theme === preset.name}
          onClick={() => setTheme(preset.name)}
          className={cn(
            "flex min-h-24 items-center gap-3 rounded-2xl px-4 py-3 text-left transition-all",
            theme === preset.name
              ? "bg-accent text-accent-foreground craft-shadow"
              : "bg-secondary/60 hover:bg-accent/60",
          )}
        >
          <span
            aria-hidden="true"
            className="flex shrink-0 gap-1"
          >
            {preset.swatches.map((color) => (
              <span
                key={color}
                className="h-8 w-3 rounded-t-sm rounded-b-lg border border-border"
                style={{ backgroundColor: color }}
              />
            ))}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-bold">
              {preset.label}
            </span>
            <span className="block text-[11px] text-muted-foreground">
              {preset.paintCount} card shades
            </span>
          </span>
          {theme === preset.name && (
            <Check
              aria-hidden="true"
              className="h-4 w-4 shrink-0"
            />
          )}
        </button>
      ))}
    </div>
  );
}

export function AccessibilityThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  return (
    <div
      role="radiogroup"
      aria-label="Accessibility theme"
      className="mt-4 grid gap-3 sm:grid-cols-3"
    >
      {accessibilityThemePresets.map((preset) => (
        <button
          key={preset.name}
          type="button"
          role="radio"
          aria-checked={theme === preset.name}
          onClick={() => setTheme(preset.name)}
          className={cn(
            "flex min-h-28 items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-colors",
            theme === preset.name
              ? "border-primary bg-accent text-accent-foreground craft-shadow"
              : "border-border bg-secondary/60 hover:bg-accent/60",
          )}
        >
          <span
            aria-hidden="true"
            className="flex shrink-0 gap-1"
          >
            {preset.swatches.map((color) => (
              <span
                key={color}
                className="h-8 w-3 rounded-t-sm rounded-b-lg border border-border"
                style={{ backgroundColor: color }}
              />
            ))}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold">{preset.label}</span>
            <span className="mt-1 block text-xs text-muted-foreground">
              {preset.description}
            </span>
          </span>
          {theme === preset.name && (
            <Check
              aria-hidden="true"
              className="h-4 w-4 shrink-0"
            />
          )}
        </button>
      ))}
    </div>
  );
}
