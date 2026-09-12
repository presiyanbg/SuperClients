import { cn } from "@/lib/utils";
import { statusLabels, type ClientStatus } from "@/data/clients";

const tone: Record<string, string> = {
  "pending-work": "bg-amber-soft/45 text-foreground",
  "pending-payment": "bg-rose/45 text-foreground",
  completed: "bg-sage/45 text-foreground",
};

const taskStatusLabels: Record<string, string> = {
  not_started: "Not Started",
  in_progress: "In Progress",
  done: "Done",
};

export function StatusPill({
  status,
  className,
}: {
  status: ClientStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold tracking-wide",
        tone[status] || "bg-amber-soft/45 text-foreground",
        className,
      )}
    >
      {statusLabels[status] || taskStatusLabels[status] || status}
    </span>
  );
}
