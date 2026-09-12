import { cn } from "@/lib/utils";
import { paintForIndex } from "@/data/themes";
import { useTheme } from "@/context/theme-context";
import { useClients } from "@/context/clients-context";
import { useTasks } from "@/context/tasks-context";
import { formatHour, type Task } from "@/data/tasks";
import { GooglyEyes } from "./GooglyEyes";
import { StatusPill } from "./StatusPill";

export function TaskStickCard({
  task,
  active,
  onSelect,
  showPriorityAndDueDate = false,
  compact = false,
}: {
  task: Task;
  active: boolean;
  onSelect: (task: Task) => void;
  showPriorityAndDueDate?: boolean;
  compact?: boolean;
}) {
  const { clients, paintIndex } = useClients();
  const { tasks, totalsForTaskId } = useTasks();
  const { theme } = useTheme();
  const totals = totalsForTaskId(task.id);
  const client = clients.find((c) => c.id === task.clientId);
  const paint = paintForIndex(paintIndex(task.clientId), theme);
  const groupedTasks = !compact && task.taskGroupId
    ? tasks.filter((item) => item.taskGroupId === task.taskGroupId)
    : [];
  const completedCount = groupedTasks.filter(
    (item) => item.status === "completed",
  ).length;

  const day = new Date(`${task.scheduledDate}T00:00:00`).toLocaleDateString(
    undefined,
    {
      weekday: "short",
      day: "numeric",
      month: "short",
    },
  );
  const dueDate = new Date(`${task.dueDate}T00:00:00`).toLocaleDateString(
    undefined,
    {
      day: "numeric",
      month: "short",
    },
  );

  return (
    <button
      type="button"
      onClick={() => onSelect(task)}
      aria-pressed={active}
      aria-label={`Task number ${task.number} for ${client?.name ?? "client"}`}
      className={cn(
        "group relative flex h-full shrink-0 snap-start flex-col items-center overflow-hidden",
        compact ? "w-36" : showPriorityAndDueDate ? "w-52" : "w-40",
        compact
          ? "rounded-2xl px-2 py-2 text-center"
          : "rounded-t-[1.75rem] rounded-b-[4.5rem] px-3 pt-4 pb-6 text-center",
        "craft-shadow transition-all duration-300 ease-out",
        "hover:-translate-y-1.5 hover:craft-shadow-lift",
        "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40",
        active && "-translate-y-1.5 craft-shadow-lift ring-4 ring-ring/50",
      )}
      style={paint}
    >
      {!compact && <GooglyEyes size="sm" />}
      <h3
        className={cn(
          "font-display leading-tight font-bold tracking-wide",
          compact ? "line-clamp-2 text-[11px]" : "mt-2.5 text-sm",
        )}
      >
        {client?.name ?? "Client"}
      </h3>
      <p
        className={cn(
          "font-display font-bold opacity-80",
          compact ? "mt-0.5 text-[10px]" : "mt-0.5 text-xs",
        )}
      >
        #{task.number}
      </p>
      <p
        className={cn(
          "font-medium opacity-75",
          compact ? "mt-1 line-clamp-2 text-[9px]" : "mt-1 text-[11px]",
        )}
      >
        {task.taskGroup?.title ?? task.title}
      </p>
      {!compact && task.taskGroup && (
        <p className="text-[10px] font-semibold opacity-65">
          {completedCount}/{task.taskGroup.quantity} complete
        </p>
      )}
      <div
        className={cn(
          compact ? "mt-2 flex flex-col items-center gap-1" : "mt-2 flex justify-center gap-1.5",
          showPriorityAndDueDate ? "flex-col items-center" : "flex-wrap",
        )}
      >
        {!showPriorityAndDueDate && (
          <StatusPill
            status={task.status}
            className="bg-card/85"
          />
        )}

        {showPriorityAndDueDate && task.taskPriority && (
          <span
            className={cn(
              "inline-flex items-center rounded-full bg-card/85 font-semibold tracking-wide text-foreground",
              compact ? "max-w-full px-2 py-0.5 text-[9px]" : "px-3 py-1 text-[11px]",
            )}
          >
            {task.taskPriority.name}
          </span>
        )}

        {showPriorityAndDueDate && (
          <span
            className={cn(
              "inline-flex items-center rounded-full bg-card/85 font-semibold tracking-wide text-foreground",
              compact ? "max-w-full px-2 py-0.5 text-[9px]" : "px-3 py-1 text-[11px]",
            )}
          >
            Due {dueDate}
          </span>
        )}
      </div>
      {!showPriorityAndDueDate && (
        <p className="mt-auto pt-3 text-[11px] font-semibold opacity-80">
          {task.hour === null
            ? `${day} · Unassigned`
            : `${day} · ${formatHour(task.hour)}`}
        </p>
      )}
      {!compact && totals.spend > 0 && (
        <p className="mt-0.5 text-[10px] font-semibold opacity-70">
          ${totals.spend.toLocaleString()} spend
        </p>
      )}
    </button>
  );
}
