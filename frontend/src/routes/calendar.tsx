import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { JobsCalendar } from "@/components/JobsCalendar";
import { JobStickCard } from "@/components/JobStickCard";
import { JobDetailSheet } from "@/components/JobDetailSheet";
import { AddJobDialog } from "@/components/AddJobDialog";
import { useJobs } from "@/context/jobs-context";
import { fetchCalendarJobs, fetchUnassignedJobs } from "@/lib/api";
import { getWeekDays, isoWeekKey, weekStart, type Job } from "@/data/jobs";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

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
  const { moveJob, resizeJob } = useJobs();
  const [selectedWeekStart, setSelectedWeekStart] = useState(weekStart);
  const [calendarJobs, setCalendarJobs] = useState<Job[]>([]);
  const [calendarLoading, setCalendarLoading] = useState(true);
  const [unassignedJobs, setUnassignedJobs] = useState<Job[]>([]);
  const [unassignedLoading, setUnassignedLoading] = useState(true);
  const [unassignedPage, setUnassignedPage] = useState(1);
  const [unassignedRefreshKey, setUnassignedRefreshKey] = useState(0);
  const [unassignedLastPage, setUnassignedLastPage] = useState(1);
  const [unassignedTotal, setUnassignedTotal] = useState(0);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [detailJob, setDetailJob] = useState<Job | null>(null);
  const draggedUnassignedJobRef = useRef<string | null>(null);
  const selectedWeekDays = getWeekDays(selectedWeekStart);
  const week = isoWeekKey(selectedWeekStart);

  const refreshCalendarJobs = async () => {
    const items = await fetchCalendarJobs(week);
    setCalendarJobs(items);
  };

  useEffect(() => {
    let cancelled = false;
    setCalendarLoading(true);
    void fetchCalendarJobs(week)
      .then((items) => {
        if (!cancelled) setCalendarJobs(items);
      })
      .catch(() => {
        if (!cancelled) setCalendarJobs([]);
      })
      .finally(() => {
        if (!cancelled) setCalendarLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [week]);

  useEffect(() => {
    let cancelled = false;
    setUnassignedLoading(true);
    void fetchUnassignedJobs(unassignedPage)
      .then((result) => {
        if (cancelled) return;
        setUnassignedJobs(result.jobs);
        setUnassignedLastPage(result.lastPage);
        setUnassignedTotal(result.total);
      })
      .catch(() => {
        if (!cancelled) setUnassignedJobs([]);
      })
      .finally(() => {
        if (!cancelled) setUnassignedLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [unassignedPage, unassignedRefreshKey]);

  const select = (job: Job) => {
    setActiveJobId(job.id);
    setDetailJob(job);
  };

  const move = (jobId: string, date: string, hour: number) => {
    void moveJob(jobId, date, hour).then(async () => {
      const [calendarItems, unassignedResult] = await Promise.all([
        fetchCalendarJobs(week),
        fetchUnassignedJobs(unassignedPage),
      ]);
      setCalendarJobs(calendarItems);
      setUnassignedJobs(unassignedResult.jobs);
      setUnassignedLastPage(unassignedResult.lastPage);
      setUnassignedTotal(unassignedResult.total);
    });
    setActiveJobId(jobId);
  };

  const resize = (
    jobId: string,
    date: string,
    hour: number,
    duration: number,
  ) => {
    void resizeJob(jobId, date, hour, duration).then(async () => {
      const calendarItems = await fetchCalendarJobs(week);
      setCalendarJobs(calendarItems);
    });
    setActiveJobId(jobId);
  };

  const shiftWeek = (days: number) => {
    const date = new Date(`${selectedWeekStart}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + days);
    setSelectedWeekStart(date.toISOString().slice(0, 10));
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
          <AddJobDialog
            onJobAdded={async () => {
              await refreshCalendarJobs();
              setUnassignedRefreshKey((key) => key + 1);
            }}
          />
        </div>
        <div className="mb-3 flex items-center justify-between gap-3">
          <button
            type="button"
            title="Previous week"
            aria-label="Previous week"
            onClick={() => shiftWeek(-7)}
            className="grid h-9 w-9 place-items-center rounded-full bg-card text-muted-foreground craft-shadow hover:bg-accent"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-sm font-semibold">
            {selectedWeekDays[0]?.short} – {selectedWeekDays[4]?.short}
          </span>
          <button
            type="button"
            title="Next week"
            aria-label="Next week"
            onClick={() => shiftWeek(7)}
            className="grid h-9 w-9 place-items-center rounded-full bg-card text-muted-foreground craft-shadow hover:bg-accent"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        {calendarLoading ? (
          <p className="py-16 text-center text-sm text-muted-foreground">
            Loading calendar…
          </p>
        ) : (
          <JobsCalendar
            jobs={calendarJobs}
            weekDays={selectedWeekDays}
            activeJobId={activeJobId}
            onSelect={select}
            onMove={move}
            onResize={resize}
          />
        )}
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
            {unassignedTotal} jobs
          </span>
        </div>
        {unassignedLoading ? (
          <p className="mt-3 text-xs text-muted-foreground">Loading jobs…</p>
        ) : unassignedJobs.length === 0 ? (
          <p className="mt-3 text-xs text-muted-foreground">
            No unassigned jobs.
          </p>
        ) : (
          <div className="mt-3 flex gap-4 overflow-x-auto pb-1">
            {unassignedJobs.map((job) => (
              <div
                key={job.id}
                draggable
                onDragStart={(event) => {
                  draggedUnassignedJobRef.current = job.id;
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", job.id);
                }}
                onDragEnd={() => {
                  window.setTimeout(() => {
                    draggedUnassignedJobRef.current = null;
                  }, 0);
                }}
                className="h-36 shrink-0 cursor-grab active:cursor-grabbing"
              >
                <JobStickCard
                  job={job}
                  active={activeJobId === job.id}
                  onSelect={(selectedJob) => {
                    if (draggedUnassignedJobRef.current === selectedJob.id) {
                      draggedUnassignedJobRef.current = null;
                      return;
                    }
                    select(selectedJob);
                  }}
                />
              </div>
            ))}
          </div>
        )}
        {unassignedLastPage > 1 && (
          <Pagination className="mt-4 justify-end">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  onClick={(event) => {
                    event.preventDefault();
                    setUnassignedPage((page) => Math.max(1, page - 1));
                  }}
                />
              </PaginationItem>
              <PaginationItem>
                <span className="px-3 text-xs text-muted-foreground">
                  Page {unassignedPage} of {unassignedLastPage}
                </span>
              </PaginationItem>
              <PaginationItem>
                <PaginationNext
                  href="#"
                  onClick={(event) => {
                    event.preventDefault();
                    setUnassignedPage((page) =>
                      Math.min(unassignedLastPage, page + 1),
                    );
                  }}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        )}
      </section>

      <JobDetailSheet
        job={detailJob}
        onOpenChange={(o) => !o && setDetailJob(null)}
        onJobAdded={refreshCalendarJobs}
      />
    </PageShell>
  );
}
