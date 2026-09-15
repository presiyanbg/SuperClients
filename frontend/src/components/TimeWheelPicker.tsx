import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

function useTouchLayout() {
  const [touchLayout, setTouchLayout] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(max-width: 1024px)");
    const update = () => setTouchLayout(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return touchLayout;
}

/** Native select on desktop; a scroll-snapping picker on touch layouts. */
export function TimeWheelPicker({
  value,
  onChange,
  options,
  allowUnassigned = false,
  className,
  testId,
  optionValue = String,
  desktopVariant = "select",
}: {
  value: string;
  onChange: (value: string) => void;
  options: number[];
  allowUnassigned?: boolean;
  className?: string;
  testId?: string;
  optionValue?: (option: number) => string;
  desktopVariant?: "select" | "time";
}) {
  const touchLayout = useTouchLayout();

  if (!touchLayout) {
    if (desktopVariant === "time") {
      return (
        <input
          data-testid={testId}
          type="time"
          step="3600"
          className={className}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      );
    }

    return (
      <select
        data-testid={testId}
        className={className}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {allowUnassigned && <option value="">Unassigned</option>}
        {!allowUnassigned && (
          <option
            value=""
            disabled
          >
            Select a start time
          </option>
        )}
        {options.map((option) => (
          <option
            key={option}
            value={optionValue(option)}
          >
            {formatTime(option)}
          </option>
        ))}
      </select>
    );
  }

  return (
    <div
      data-testid={testId}
      aria-label="Start time"
      className={cn(
        "h-32 snap-y snap-mandatory overflow-y-auto rounded-2xl bg-secondary py-10 outline-none focus-within:ring-2 focus-within:ring-ring/40",
        className,
      )}
      role="listbox"
      tabIndex={0}
      onKeyDown={(event) => {
        const values = allowUnassigned
          ? ["", ...options.map(optionValue)]
          : options.map(optionValue);
        const index = Math.max(0, values.indexOf(value));
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          onChange(
            values[
              Math.max(
                0,
                Math.min(
                  values.length - 1,
                  index + (event.key === "ArrowDown" ? 1 : -1),
                ),
              )
            ]!,
          );
        }
      }}
    >
      {allowUnassigned && (
        <WheelOption
          value=""
          label="Unassigned"
          selected={value === ""}
          onSelect={onChange}
        />
      )}
      {options.map((option) => (
        <WheelOption
          key={option}
          value={optionValue(option)}
          label={formatTime(option)}
          selected={value === optionValue(option)}
          onSelect={onChange}
        />
      ))}
    </div>
  );
}

function WheelOption({
  value,
  label,
  selected,
  onSelect,
}: {
  value: string;
  label: string;
  selected: boolean;
  onSelect: (value: string) => void;
}) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      onClick={() => onSelect(value)}
      className={cn(
        "block h-11 w-full snap-center px-4 text-center text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
        selected ? "bg-primary/20 text-foreground" : "text-muted-foreground",
      )}
    >
      {label}
    </button>
  );
}

export function formatTime(value: number) {
  const hour = Math.floor(value) % 12 || 12;
  return `${hour}:${value % 1 === 0.5 ? "30" : "00"} ${value >= 12 ? "PM" : "AM"}`;
}
