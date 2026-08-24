import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { JobsCalendar } from "@/components/JobsCalendar";
import { JobStickCard } from "@/components/JobStickCard";
import { JobDetailSheet } from "@/components/JobDetailSheet";
import { useJobs } from "@/context/jobs-context";
import { type Job } from "@/data/jobs";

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
    a.date === b.date ? a.hour - b.hour : a.date < b.date ? -1 : 1,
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
           <JobsCalendar
             jobs={jobs}
             activeJobId={activeJobId}
             onSelect={select}
             onMove={move}
           />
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
