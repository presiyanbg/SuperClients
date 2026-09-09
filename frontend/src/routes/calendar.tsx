import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/PageShell";
import { JobsCalendar } from "@/components/JobsCalendar";
import { JobStickCard } from "@/components/JobStickCard";
import { JobDetailSheet } from "@/components/JobDetailSheet";
import { AddJobDialog } from "@/components/AddJobDialog";
import { useJobs } from "@/context/jobs-context";
import { type Job } from "@/data/jobs";

export const Route = createFileRoute("/calendar")({
  head: () => ({
    meta: [
      { title: "Calendar — Stickly Client Manager" },
      {
        name: "description",
        content: "A weekly working-hours calendar of scheduled jobs.",
      },
      { property: "og:title", content: "Calendar — Stickly Client Manager" },
      {
        property: "og:description",
        content: "Schedule jobs across the week.",
      },
    ],
  }),
  component: JobsPage,
});

function JobsPage() {
  const { jobs: allJobs, moveJob } = useJobs();
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [detailJob, setDetailJob] = useState<Job | null>(null);
  const jobs = [...allJobs].sort((a, b) =>
    a.scheduledDate === b.scheduledDate
      ? (a.hour ?? 99) - (b.hour ?? 99)
      : a.scheduledDate < b.scheduledDate
        ? -1
        : 1,
  );
  const unassignedJobs = jobs.filter((job) => job.hour === null);

  const select = (job: Job) => {
    setActiveJobId(job.id);
    setDetailJob(job);
  };

  const move = (jobId: string, date: string, hour: number) => {
    moveJob(jobId, date, hour);
    setActiveJobId(jobId);
  };

  return (
    <PageShell
      title="Calendar"
      subtitle="This week's working hours."
    >
      <section
        aria-label="Job calendar"
        className="min-h-0 pb-20"
      >
        <div className="mb-3 flex justify-end">
          <AddJobDialog />
        </div>
        <JobsCalendar
          jobs={jobs}
          activeJobId={activeJobId}
          onSelect={select}
          onMove={move}
        />
      </section>

      <section
        aria-label="Unassigned weekly jobs"
        className="rounded-3xl bg-card p-4 craft-shadow"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-sm font-bold tracking-[0.08em]">
            Unassigned jobs
          </h2>
          <span className="text-xs text-muted-foreground">
            Drag a job onto the calendar
          </span>
        </div>
        {unassignedJobs.length === 0 ? (
          <p className="mt-3 text-xs text-muted-foreground">
            No unassigned jobs this week.
          </p>
        ) : (
          <div className="mt-3 flex gap-4 overflow-x-auto pb-1">
            {unassignedJobs.map((job) => (
              <div
                key={job.id}
                draggable
                onDragStart={(event) => {
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", job.id);
                }}
                className="h-36 shrink-0 cursor-grab active:cursor-grabbing"
              >
                <JobStickCard
                  job={job}
                  active={activeJobId === job.id}
                  onSelect={select}
                />
              </div>
            ))}
          </div>
        )}
      </section>

      <JobDetailSheet
        job={detailJob}
        onOpenChange={(o) => !o && setDetailJob(null)}
      />
    </PageShell>
  );
}
