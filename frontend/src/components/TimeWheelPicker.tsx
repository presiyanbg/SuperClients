import { cn } from "@/lib/utils";

/** A native select keeps start-time fields compact on every device. */
export function TimeWheelPicker({
  value,
  onChange,
  options,
  allowUnassigned = false,
  className,
  testId,
  optionValue = String,
  disabled = false,
}: {
  value: string;
  onChange: (value: string) => void;
  options: number[];
  allowUnassigned?: boolean;
  className?: string;
  testId?: string;
  optionValue?: (option: number) => string;
  disabled?: boolean;
}) {
  return (
    <select
      data-testid={testId}
      className={cn("h-10 min-h-10 py-0", className)}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      disabled={disabled}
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

export function TimePartsPicker({
  value,
  onChange,
  hours,
  allowUnassigned = false,
  label = "Start time",
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  hours: number[];
  allowUnassigned?: boolean;
  label?: string;
  className?: string;
}) {
  const numericValue = value === "" ? null : Number(value);
  const selectedHour =
    numericValue === null ? "" : String(Math.floor(numericValue));
  const selectedMinutes =
    numericValue === null
      ? 0
      : Math.round((numericValue - Math.floor(numericValue)) * 60);
  const minuteOptions = Array.from({ length: 12 }, (_, index) => index * 5);
  const update = (nextHour: string, nextMinutes: number) => {
    if (nextHour === "") {
      onChange("");
      return;
    }
    onChange(String((Number(nextHour) * 60 + nextMinutes) / 60));
  };

  return (
    <div className="grid grid-cols-2 gap-2">
      <span className="space-y-1">
        <span className="block text-[11px] text-muted-foreground">Hours</span>

        <select
          aria-label={`${label} hours`}
          className={cn("h-10 min-h-10 py-0", className)}
          value={selectedHour}
          onChange={(event) => update(event.target.value, selectedMinutes)}
        >
          {allowUnassigned && <option value="">Unassigned</option>}
          {!allowUnassigned && (
            <option
              value=""
              disabled
            >
              Hour
            </option>
          )}
          {hours.map((hour) => (
            <option
              key={hour}
              value={hour}
            >
              {hour}
            </option>
          ))}
        </select>
      </span>

      <span className="space-y-1">
        <span className="block text-[11px] text-muted-foreground">Minutes</span>

        <select
          aria-label={`${label} minutes`}
          className={cn("h-10 min-h-10 py-0", className)}
          value={selectedMinutes}
          disabled={selectedHour === ""}
          onChange={(event) => update(selectedHour, Number(event.target.value))}
        >
          {minuteOptions.map((minutes) => (
            <option
              key={minutes}
              value={minutes}
            >
              {String(minutes).padStart(2, "0")}
            </option>
          ))}
        </select>
      </span>
    </div>
  );
}

export function formatTime(value: number) {
  const hour = Math.floor(value) % 12 || 12;
  return `${hour}:${value % 1 === 0.5 ? "30" : "00"} ${value >= 12 ? "PM" : "AM"}`;
}
