import { cn } from "@/lib/utils";
import { paintForIndex } from "@/data/themes";
import { useTheme } from "@/context/theme-context";
import { useClients } from "@/context/clients-context";
import { formatHour, type Task } from "@/data/tasks";
import type { Moment } from "@/data/moments";

const weekdayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function isoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function TasksMonthCalendar({
  month,
  tasks,
  moments,
  activeTaskId,
  activeMomentId,
  onSelect,
  onSelectMoment,
  onScroll,
  showWeekends = true,
}: {
  month: string;
  tasks: Task[];
  moments: Moment[];
  activeTaskId: string | null;
  activeMomentId: string | null;
  onSelect: (task: Task) => void;
  onSelectMoment: (moment: Moment) => void;
  onScroll?: () => void;
  showWeekends?: boolean;
}) {
  const { clients, paintIndex } = useClients();
  const { theme } = useTheme();
  const start = new Date(`${month}-01T00:00:00Z`);
  start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
  const days = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + index);
    return isoDate(date);
  });
  const visibleLabels = showWeekends ? weekdayLabels : weekdayLabels.slice(0, 5);
  const visibleDays = showWeekends
    ? days
    : days.filter((date) => {
        const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
        return weekday !== 0 && weekday !== 6;
      });
  const gridClass = showWeekends ? "grid-cols-7" : "grid-cols-5";

  return (
    <div
      className="calendar-scroll h-full overflow-auto rounded-3xl bg-card p-3 craft-shadow sm:p-4"
      onScroll={onScroll}
    >
      <div className="min-w-2xl">
        <div className={cn("grid gap-2", gridClass)}>
          {visibleLabels.map((label) => (
            <span
              key={label}
              className="rounded-full bg-accent/50 py-1.5 text-center text-[11px] font-semibold"
            >
              {label}
            </span>
          ))}
        </div>

        <div className={cn("mt-2 grid gap-2", gridClass)}>
          {visibleDays.map((date) => {
            const inMonth = date.startsWith(month);
            const dayTasks = tasks.filter((task) => task.scheduledDate === date);
            const dayMoments = moments.filter(
              (moment) => moment.scheduledDate === date,
            );
            return (
              <div
                key={date}
                className={cn(
                  "min-h-28 rounded-2xl bg-muted/45 p-2",
                  !inMonth && "opacity-40",
                )}
              >
                <span className="text-xs font-bold text-muted-foreground">
                  {Number(date.slice(-2))}
                </span>

                <div className="mt-1 space-y-1">
                  {dayTasks.map((task) => {
                    const client = clients.find(
                      (item) => item.id === task.clientId,
                    );
                    const paint = paintForIndex(
                      paintIndex(task.clientId),
                      theme,
                    );
                    return (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => onSelect(task)}
                        className={cn(
                          "block w-full truncate rounded-lg px-1.5 py-1 text-left text-[10px] font-semibold transition-transform hover:-translate-y-px",
                          activeTaskId === task.id && "ring-2 ring-ring/60",
                        )}
                        style={paint}
                      >
                        {task.hour === null
                          ? "Unscheduled"
                          : formatHour(task.hour)}{" "}
                        {client?.name ?? "Client"}
                      </button>
                    );
                  })}

                  {dayMoments.map((moment) => (
                    <button
                      key={moment.id}
                      type="button"
                      onClick={() => onSelectMoment(moment)}
                      className={cn(
                        "block w-full truncate rounded-lg border border-primary bg-primary/50 px-1.5 py-1 text-left text-[10px] font-semibold text-primary",
                        activeMomentId === moment.id && "ring-2 ring-ring/60",
                      )}
                    >
                      {moment.hour === null
                        ? "Any time"
                        : formatHour(moment.hour)}{" "}
                      {moment.title}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
