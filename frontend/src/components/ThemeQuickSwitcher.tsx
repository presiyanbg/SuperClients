import { Accessibility, Type } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTheme } from "@/context/theme-context";
import {
  accessibilityThemePresets,
  type AccessibilityThemeName,
} from "@/data/themes";

const icons: Record<AccessibilityThemeName, typeof Accessibility> = {
  default: Accessibility,
  "high-contrast": Accessibility,
  "large-text": Type,
};

export function ThemeQuickSwitcher() {
  const { theme, setTheme } = useTheme();
  const accessibilityTheme = [
    "default",
    "high-contrast",
    "large-text",
  ].includes(theme)
    ? (theme as AccessibilityThemeName)
    : "default";
  const Icon = icons[accessibilityTheme];
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Accessibility options"
          title="Accessibility options"
          data-testid="theme-quick-toggle"
          className="grid h-10 w-10 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground"
        >
          <Icon
            aria-hidden="true"
            className="h-4 w-4"
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-56"
      >
        <DropdownMenuRadioGroup
          value={accessibilityTheme}
          onValueChange={(value) => setTheme(value as AccessibilityThemeName)}
        >
          {accessibilityThemePresets.map((preset) => (
            <DropdownMenuRadioItem
              key={preset.name}
              value={preset.name}
            >
              {preset.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
