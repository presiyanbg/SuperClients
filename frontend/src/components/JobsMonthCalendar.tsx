import { cn } from "@/lib/utils";
import { paintForIndex } from "@/data/themes";
import { useTheme } from "@/context/theme-context";
import { useClients } from "@/context/clients-context";
import { formatHour, type Job } from "@/data/jobs";
import type { Moment } from "@/data/moments";

const weekdayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function isoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function JobsMonthCalendar({
  month,
  jobs,
  moments,
  activeJobId,
  activeMomentId,
  onSelect,
  onSelectMoment,
  onScroll,
}: {
  month: string;
  jobs: Job[];
  moments: Moment[];
  activeJobId: string | null;
  activeMomentId: string | null;
  onSelect: (job: Job) => void;
  onSelectMoment: (moment: Moment) => void;
  onScroll?: () => void;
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

  return (
    <div
      className="h-full overflow-auto rounded-3xl bg-card p-3 craft-shadow sm:p-4"
      onScroll={onScroll}
    >
      <div className="min-w-2xl">
        <div className="grid grid-cols-7 gap-2">
          {weekdayLabels.map((label) => (
            <span
              key={label}
              className="rounded-full bg-accent/50 py-1.5 text-center text-[11px] font-semibold"
            >
              {label}
            </span>
          ))}
        </div>

        <div className="mt-2 grid grid-cols-7 gap-2">
          {days.map((date) => {
            const inMonth = date.startsWith(month);
            const dayJobs = jobs.filter((job) => job.scheduledDate === date);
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
                  {dayJobs.map((job) => {
                    const client = clients.find(
                      (item) => item.id === job.clientId,
                    );
                    const paint = paintForIndex(
                      paintIndex(job.clientId),
                      theme,
                    );
                    return (
                      <button
                        key={job.id}
                        type="button"
                        onClick={() => onSelect(job)}
                        className={cn(
                          "block w-full truncate rounded-lg px-1.5 py-1 text-left text-[10px] font-semibold transition-transform hover:-translate-y-px",
                          activeJobId === job.id && "ring-2 ring-ring/60",
                        )}
                        style={paint}
                      >
                        {job.hour === null
                          ? "Unscheduled"
                          : formatHour(job.hour)}{" "}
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
