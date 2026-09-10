import { cn } from "@/lib/utils";
import { paintForIndex } from "@/data/themes";
import { useTheme } from "@/context/theme-context";
import { useClients } from "@/context/clients-context";
import { useJobs } from "@/context/jobs-context";
import { formatHour, type Job } from "@/data/jobs";
import { GooglyEyes } from "./GooglyEyes";
import { StatusPill } from "./StatusPill";

export function JobStickCard({
  job,
  active,
  onSelect,
  showPriorityAndDueDate = false,
}: {
  job: Job;
  active: boolean;
  onSelect: (job: Job) => void;
  showPriorityAndDueDate?: boolean;
}) {
  const { clients, paintIndex } = useClients();
  const { jobs, totalsForJobId } = useJobs();
  const { theme } = useTheme();
  const totals = totalsForJobId(job.id);
  const client = clients.find((c) => c.id === job.clientId);
  const paint = paintForIndex(paintIndex(job.clientId), theme);
  const groupedJobs = job.jobGroupId
    ? jobs.filter((item) => item.jobGroupId === job.jobGroupId)
    : [];
  const completedCount = groupedJobs.filter(
    (item) => item.status === "completed",
  ).length;

  const day = new Date(`${job.scheduledDate}T00:00:00`).toLocaleDateString(
    undefined,
    {
      weekday: "short",
      day: "numeric",
      month: "short",
    },
  );
  const dueDate = new Date(`${job.dueDate}T00:00:00`).toLocaleDateString(
    undefined,
    {
      day: "numeric",
      month: "short",
    },
  );

  return (
    <button
      type="button"
      onClick={() => onSelect(job)}
      aria-pressed={active}
      aria-label={`Job number ${job.number} for ${client?.name ?? "client"}`}
      className={cn(
        "group relative flex h-full shrink-0 snap-start flex-col items-center overflow-hidden",
        showPriorityAndDueDate ? "w-52" : "w-40",
        "rounded-t-[1.75rem] rounded-b-[4.5rem] px-3 pt-4 pb-6 text-center",
        "craft-shadow transition-all duration-300 ease-out",
        "hover:-translate-y-1.5 hover:craft-shadow-lift",
        "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40",
        active && "-translate-y-1.5 craft-shadow-lift ring-4 ring-ring/50",
        paint.bg,
        paint.text,
      )}
    >
      <GooglyEyes size="sm" />
      <h3 className="mt-2.5 font-display text-sm leading-tight font-bold tracking-wide">
        {client?.name ?? "Client"}
      </h3>
      <p className="mt-0.5 font-display text-xs font-bold opacity-80">
        #{job.number}
      </p>
      <p className="mt-1 text-[11px] font-medium opacity-75">
        {job.jobGroup?.title ?? job.title}
      </p>
      {job.jobGroup && (
        <p className="text-[10px] font-semibold opacity-65">
          {completedCount}/{job.jobGroup.quantity} complete
        </p>
      )}
      <div
        className={cn(
          "mt-2 flex justify-center gap-1.5",
          showPriorityAndDueDate ? "flex-col items-center" : "flex-wrap",
        )}
      >
        {!showPriorityAndDueDate && (
          <StatusPill
            status={job.status}
            className="bg-card/85"
          />
        )}

        {showPriorityAndDueDate && job.jobPriority && (
          <span className="inline-flex items-center rounded-full bg-card/85 px-3 py-1 text-[11px] font-semibold tracking-wide text-foreground">
            {job.jobPriority.name}
          </span>
        )}

        {showPriorityAndDueDate && (
          <span className="inline-flex items-center rounded-full bg-card/85 px-3 py-1 text-[11px] font-semibold tracking-wide text-foreground">
            Due {dueDate}
          </span>
        )}
      </div>
      {!showPriorityAndDueDate && (
        <p className="mt-auto pt-3 text-[11px] font-semibold opacity-80">
          {job.hour === null
            ? `${day} · Unassigned`
            : `${day} · ${formatHour(job.hour)}`}
        </p>
      )}
      {totals.spend > 0 && (
        <p className="mt-0.5 text-[10px] font-semibold opacity-70">
          ${totals.spend.toLocaleString()} spend
        </p>
      )}
    </button>
  );
}
