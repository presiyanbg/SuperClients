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

export function formatTime(value: number) {
  const hour = Math.floor(value) % 12 || 12;
  return `${hour}:${value % 1 === 0.5 ? "30" : "00"} ${value >= 12 ? "PM" : "AM"}`;
}
