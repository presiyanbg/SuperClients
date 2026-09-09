import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  icon: Icon,
  tint,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  tint: string;
}) {
  return (
    <div className="rounded-3xl bg-card p-5 craft-shadow">
      <span
        className={cn("grid h-10 w-10 place-items-center rounded-2xl", tint)}
        aria-hidden
      >
        <Icon className="h-5 w-5 text-foreground/70" />
      </span>
      <p className="mt-4 font-display text-2xl font-bold tracking-wide">
        {value}
      </p>
      <p className="mt-1 text-xs font-medium text-muted-foreground">{label}</p>
    </div>
  );
}
