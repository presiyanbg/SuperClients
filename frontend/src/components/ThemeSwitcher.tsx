import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/context/theme-context";
import { themePresets } from "@/data/themes";

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
    >
      {themePresets.map((preset) => {
        const active = theme === preset.name;
        return (
          <button
            key={preset.name}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setTheme(preset.name)}
            className={cn(
              "flex items-center gap-3 rounded-2xl px-4 py-3 text-left transition-all",
              active
                ? "bg-accent text-accent-foreground craft-shadow"
                : "bg-secondary/60 hover:bg-accent/60",
            )}
          >
            <span
              aria-hidden
              className="flex shrink-0 gap-1"
            >
              {preset.swatches.map((c) => (
                <span
                  key={c}
                  className="h-8 w-3 rounded-t-sm rounded-b-lg border border-border"
                  style={{ backgroundColor: c }}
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
            {active && <Check className="h-4 w-4 shrink-0" />}
          </button>
        );
      })}
    </div>
  );
}
