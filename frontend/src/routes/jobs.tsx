import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { JobsCalendar } from "@/components/JobsCalendar";
import { JobStickCard } from "@/components/JobStickCard";
import { JobDetailSheet } from "@/components/JobDetailSheet";
import { AddJobDialog } from "@/components/AddJobDialog";
import { useJobs } from "@/context/jobs-context";
import { type Job, weekDays } from "@/data/jobs";

export const Route = createFileRoute("/jobs")({
  head: () => ({
    meta: [
      { title: "Jobs — Stickly Client Manager" },
      {
        name: "description",
        content:
          "A weekly working-hours calendar of scheduled jobs, plus a carousel of job sticks coloured by client.",
      },
      { property: "og:title", content: "Jobs — Stickly Client Manager" },
      {
        property: "og:description",
        content: "Schedule jobs across the week and browse them as painted job sticks.",
      },
    ],
  }),
  component: JobsPage,
});

function JobsPage() {
  const { jobs: allJobs, moveJob } = useJobs();
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [detailJob, setDetailJob] = useState<Job | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const jobs = [...allJobs].sort((a, b) =>
    a.date === b.date ? (a.hour ?? 99) - (b.hour ?? 99) : a.date < b.date ? -1 : 1,
  );
  const unassignedJobs = jobs.filter(
    (job) => job.hour === null && weekDays.some((day) => day.date === job.date),
  );

  const select = (job: Job) => {
    setActiveJobId(job.id);
    setDetailJob(job);
  };

  const move = (jobId: string, date: string, hour: number) => {
    moveJob(jobId, date, hour);
    setActiveJobId(jobId);
  };

  // Scroll the carousel to whichever job was picked (calendar or card).
  useEffect(() => {
    if (!activeJobId || !trackRef.current) return;
    const el = trackRef.current.querySelector<HTMLElement>(`[data-job="${activeJobId}"]`);
    el?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }, [activeJobId]);

  const nudge = (dir: -1 | 1) =>
    trackRef.current?.scrollBy({ left: dir * 340, behavior: "smooth" });

  return (
    <PageShell title="Jobs" subtitle="This week's working hours, and every job stick in play.">
      <div className="flex h-[clamp(34rem,calc(100vh-14rem),44rem)] flex-col gap-5">
        <section aria-label="Job calendar" className="min-h-0 flex-[2]">
          <div className="mb-3 flex justify-end"><AddJobDialog /></div>
          <JobsCalendar
            jobs={jobs}
            activeJobId={activeJobId}
            onSelect={select}
            onMove={move}
          />
        </section>

        <section aria-label="Unassigned weekly jobs" className="rounded-3xl bg-card p-4 craft-shadow">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-sm font-bold tracking-[0.08em]">Unassigned this week</h2>
            <span className="text-xs text-muted-foreground">Drag a job onto the calendar</span>
          </div>
          {unassignedJobs.length === 0 ? (
            <p className="mt-3 text-xs text-muted-foreground">No unassigned jobs this week.</p>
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
                  <JobStickCard job={job} active={activeJobId === job.id} onSelect={select} />
                </div>
              ))}
            </div>
          )}
        </section>


        <section aria-label="Job carousel" className="flex min-h-0 flex-1 flex-col">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-sm font-bold tracking-[0.08em]">All jobs</h2>
            <div className="flex gap-2">
              <button
                type="button"
                aria-label="Scroll jobs left"
                onClick={() => nudge(-1)}
                className="grid h-9 w-9 place-items-center rounded-full bg-card craft-shadow transition-transform hover:scale-105"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Scroll jobs right"
                onClick={() => nudge(1)}
                className="grid h-9 w-9 place-items-center rounded-full bg-card craft-shadow transition-transform hover:scale-105"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div
            ref={trackRef}
            className="mt-3 flex min-h-0 flex-1 snap-x snap-mandatory gap-5 overflow-x-auto overflow-y-hidden px-1 pb-3"
          >
            {jobs.map((job) => (
              <div key={job.id} data-job={job.id} className="h-full py-1">
                <JobStickCard job={job} active={activeJobId === job.id} onSelect={select} />
              </div>
            ))}
          </div>
        </section>
      </div>

      <JobDetailSheet job={detailJob} onOpenChange={(o) => !o && setDetailJob(null)} />
    </PageShell>
  );
}
