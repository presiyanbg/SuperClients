import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { JobsCalendar } from "@/components/JobsCalendar";
import { JobStickCard } from "@/components/JobStickCard";
import { JobDetailSheet } from "@/components/JobDetailSheet";
import { AddJobDialog } from "@/components/AddJobDialog";
import { AddMomentDialog } from "@/components/AddMomentDialog";
import { useJobs } from "@/context/jobs-context";
import {
  fetchCalendarJobs,
  fetchUnassignedJobs,
  getMoments,
  createMoment,
  deleteMoment,
  updateMoment,
  updateJobApi,
  type MomentPayload,
} from "@/lib/api";
import {
  getCurrentWeekStart,
  getWeekDays,
  isoWeekKey,
  type Job,
} from "@/data/jobs";
import type { Moment } from "@/data/moments";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { cachedQueryOptions, queryKeys } from "@/lib/query-cache";
import { createTemporaryId } from "@/lib/utils";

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
  const queryClient = useQueryClient();
  const [hasMounted, setHasMounted] = useState(false);
  const [selectedWeekStart, setSelectedWeekStart] =
    useState(getCurrentWeekStart);
  const [unassignedPage, setUnassignedPage] = useState(1);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [detailJob, setDetailJob] = useState<Job | null>(null);
  const [detailMoment, setDetailMoment] = useState<Moment | null>(null);
  const draggedUnassignedJobRef = useRef<string | null>(null);
  const selectedWeekDays = getWeekDays(selectedWeekStart);
  const week = isoWeekKey(selectedWeekStart);
  const calendarJobsQuery = useQuery(
    cachedQueryOptions("calendar", {
      queryKey: queryKeys.jobs.calendar(week),
      queryFn: () => fetchCalendarJobs(week),
    }),
  );
  const momentsQuery = useQuery(
    cachedQueryOptions("calendar", {
      queryKey: queryKeys.moments(week),
      queryFn: () => getMoments(week),
    }),
  );
  const unassignedQuery = useQuery(
    cachedQueryOptions("calendar", {
      queryKey: queryKeys.jobs.unassigned(unassignedPage),
      queryFn: () => fetchUnassignedJobs(unassignedPage),
    }),
  );
  const calendarJobs: Job[] = calendarJobsQuery.data || [];
  const calendarMoments: Moment[] = momentsQuery.data || [];
  const unassignedJobs: Job[] = unassignedQuery.data?.jobs || [];
  const unassignedLastPage = unassignedQuery.data?.lastPage || 1;
  const unassignedTotal = unassignedQuery.data?.total || 0;
  const calendarLoading =
    !hasMounted ||
    (calendarJobsQuery.isPending && calendarJobsQuery.data === undefined) ||
    (momentsQuery.isPending && momentsQuery.data === undefined);
  const unassignedLoading =
    !hasMounted ||
    (unassignedQuery.isPending && unassignedQuery.data === undefined);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  const updateCalendarJobs = (updater: (current: Job[]) => Job[]) => {
    queryClient.setQueryData<Job[]>(
      queryKeys.jobs.calendar(week),
      (current = []) => updater(current),
    );
  };
  const updateCalendarMoments = (updater: (current: Moment[]) => Moment[]) => {
    queryClient.setQueryData<Moment[]>(
      queryKeys.moments(week),
      (current = []) => updater(current),
    );
  };
  const updateUnassignedJobs = (updater: (current: Job[]) => Job[]) => {
    queryClient.setQueryData<Awaited<ReturnType<typeof fetchUnassignedJobs>>>(
      queryKeys.jobs.unassigned(unassignedPage),
      (current) => ({
        ...(current || {
          jobs: [],
          currentPage: unassignedPage,
          lastPage: 1,
          total: 0,
        }),
        jobs: updater(current?.jobs || []),
      }),
    );
  };
  const refreshCalendar = async () => {
    await Promise.all([
      calendarJobsQuery.refetch(),
      momentsQuery.refetch(),
      unassignedQuery.refetch(),
    ]);
  };

  const select = (job: Job) => {
    setActiveJobId(job.id);
    setDetailJob(job);
  };

  const selectMoment = (moment: Moment) => {
    setDetailMoment(moment);
  };

  const move = (
    jobId: string,
    date: string,
    hour: number,
    fromUnassigned = false,
  ) => {
    const job = [...calendarJobs, ...unassignedJobs].find(
      (item) => item.id === jobId,
    );
    if (!job) return;
    const previousCalendar = calendarJobs;
    const previousUnassigned = unassignedJobs;
    const movedJob = {
      ...job,
      scheduledDate: date,
      hour,
      status:
        fromUnassigned && job.status === "not_started"
          ? "in_progress"
          : job.status,
    };
    void queryClient.cancelQueries({
      queryKey: queryKeys.jobs.calendar(week),
    });
    void queryClient.cancelQueries({
      queryKey: queryKeys.jobs.unassigned(unassignedPage),
    });
    updateCalendarJobs((current) => {
      const hasJob = current.some((item) => item.id === jobId);
      return hasJob
        ? current.map((item) => (item.id === jobId ? movedJob : item))
        : [...current, movedJob];
    });
    updateUnassignedJobs((current) =>
      current.filter((item) => item.id !== jobId),
    );
    void moveJob(jobId, date, hour, fromUnassigned).catch(() => {
      updateCalendarJobs(() => previousCalendar);
      updateUnassignedJobs(() => previousUnassigned);
      toast.error("Couldn’t move the job. It has been restored.");
    });
    setActiveJobId(jobId);
  };

  const resize = (
    jobId: string,
    date: string,
    hour: number,
    duration: number,
  ) => {
    const previousCalendar = calendarJobs;
    void queryClient.cancelQueries({
      queryKey: queryKeys.jobs.calendar(week),
    });
    updateCalendarJobs((current) =>
      current.map((item) =>
        item.id === jobId
          ? { ...item, scheduledDate: date, hour, duration }
          : item,
      ),
    );
    void resizeJob(jobId, date, hour, duration).catch(() => {
      updateCalendarJobs(() => previousCalendar);
      toast.error("Couldn’t resize the job. It has been restored.");
    });
    setActiveJobId(jobId);
  };

  const toggleDone = (job: Job) => {
    if (job.hour === null) return;

    const previousCalendar = calendarJobs;
    const previousDetailJob = detailJob;
    const status = job.status === "done" ? "in_progress" : "done";

    void queryClient.cancelQueries({
      queryKey: queryKeys.jobs.calendar(week),
    });
    updateCalendarJobs((current) =>
      current.map((item) => (item.id === job.id ? { ...item, status } : item)),
    );
    setDetailJob((current) =>
      current?.id === job.id ? { ...current, status } : current,
    );

    void updateJobApi(job.id, { status })
      .then(() =>
        queryClient.invalidateQueries({
          queryKey: queryKeys.jobs.calendar(week),
        }),
      )
      .catch(() => {
        updateCalendarJobs(() => previousCalendar);
        setDetailJob(previousDetailJob);
        toast.error("Couldn’t update the job status. It has been restored.");
      });
  };

  const moveMoment = (momentId: string, date: string, hour: number) => {
    const moment = calendarMoments.find((item) => item.id === momentId);
    if (moment && moment.scheduledDate === date && moment.hour === hour) {
      return;
    }
    const previousMoments = calendarMoments;
    void queryClient.cancelQueries({ queryKey: queryKeys.moments(week) });
    updateCalendarMoments((current) =>
      current.map((item) =>
        item.id === momentId ? { ...item, scheduledDate: date, hour } : item,
      ),
    );
    void updateMoment(momentId, { scheduled_date: date, hour })
      .then(() => queryClient.invalidateQueries({ queryKey: ["moments"] }))
      .catch(() => {
        updateCalendarMoments(() => previousMoments);
        toast.error("Couldn’t move the moment. It has been restored.");
      });
  };

  const resizeMoment = (
    momentId: string,
    date: string,
    hour: number,
    duration: number,
  ) => {
    const moment = calendarMoments.find((item) => item.id === momentId);
    if (
      moment &&
      moment.scheduledDate === date &&
      moment.hour === hour &&
      moment.duration === duration
    ) {
      return;
    }
    const previousMoments = calendarMoments;
    void queryClient.cancelQueries({ queryKey: queryKeys.moments(week) });
    updateCalendarMoments((current) =>
      current.map((item) =>
        item.id === momentId
          ? { ...item, scheduledDate: date, hour, duration }
          : item,
      ),
    );
    void updateMoment(momentId, {
      scheduled_date: date,
      hour,
      duration,
    })
      .then(() => queryClient.invalidateQueries({ queryKey: ["moments"] }))
      .catch(() => {
        updateCalendarMoments(() => previousMoments);
        toast.error("Couldn’t resize the moment. It has been restored.");
      });
  };

  const saveMoment = (payload: MomentPayload, moment?: Moment) => {
    if (moment) {
      const previousMoments = calendarMoments;
      void queryClient.cancelQueries({ queryKey: queryKeys.moments(week) });
      const nextMoment: Moment = {
        ...moment,
        title: payload.title,
        info: payload.info,
        scheduledDate: payload.scheduled_date,
        hour: payload.hour ?? null,
        duration: payload.duration ?? 1,
      };
      updateCalendarMoments((current) =>
        current.map((item) => (item.id === moment.id ? nextMoment : item)),
      );
      return updateMoment(moment.id, payload)
        .then(() => queryClient.invalidateQueries({ queryKey: ["moments"] }))
        .catch(() => {
          updateCalendarMoments(() => previousMoments);
          toast.error("Couldn’t save the moment. It has been restored.");
        });
      return;
    }

    const temporaryMoment: Moment = {
      id: createTemporaryId(),
      title: payload.title,
      info: payload.info,
      scheduledDate: payload.scheduled_date,
      hour: payload.hour ?? null,
      duration: payload.duration ?? 1,
    };
    void queryClient.cancelQueries({ queryKey: queryKeys.moments(week) });
    updateCalendarMoments((current) => [...current, temporaryMoment]);
    return createMoment(payload)
      .then((created) => {
        const savedMoment: Moment = {
          ...temporaryMoment,
          id: created.id,
          title: created.title ?? temporaryMoment.title,
          info: created.info ?? temporaryMoment.info,
          scheduledDate:
            created.scheduledDate ??
            created.scheduled_date ??
            temporaryMoment.scheduledDate,
          hour: created.hour ?? temporaryMoment.hour,
          duration: created.duration ?? temporaryMoment.duration,
        };
        updateCalendarMoments((current) =>
          current.map((item) =>
            item.id === temporaryMoment.id ? savedMoment : item,
          ),
        );
        void queryClient.invalidateQueries({ queryKey: ["moments"] });
      })
      .catch(() => {
        updateCalendarMoments((current) =>
          current.filter((item) => item.id !== temporaryMoment.id),
        );
        toast.error("Couldn’t add the moment. It has been removed.");
      });
  };

  const removeMoment = (moment: Moment) => {
    const previousMoments = calendarMoments;
    void queryClient.cancelQueries({ queryKey: queryKeys.moments(week) });
    updateCalendarMoments((current) =>
      current.filter((item) => item.id !== moment.id),
    );
    return deleteMoment(moment.id)
      .then(() => queryClient.invalidateQueries({ queryKey: ["moments"] }))
      .catch(() => {
        updateCalendarMoments(() => previousMoments);
        toast.error("Couldn’t delete the moment. It has been restored.");
      });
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
        <div className="mb-3 flex justify-end gap-3">
          <AddJobDialog
            onJobAdded={async () => {
              await refreshCalendar();
            }}
          />
          <AddMomentDialog onMomentChange={saveMoment} />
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
          <CalendarSkeleton />
        ) : (
          <JobsCalendar
            jobs={calendarJobs}
            moments={calendarMoments}
            weekDays={selectedWeekDays}
            activeJobId={activeJobId}
            activeMomentId={detailMoment?.id || null}
            onSelect={select}
            onSelectMoment={selectMoment}
            onToggleDone={toggleDone}
            onMove={move}
            onMoveMoment={moveMoment}
            onResize={resize}
            onResizeMoment={resizeMoment}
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
            {hasMounted ? unassignedTotal : 0} jobs
          </span>
        </div>
        {unassignedLoading ? (
          <div className="mt-3 flex gap-4 overflow-hidden pb-1">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton
                key={index}
                variant="box"
                className="h-52 w-52 shrink-0"
              />
            ))}
          </div>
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
                  event.dataTransfer.setData(
                    "text/plain",
                    `unassigned-job:${job.id}`,
                  );
                }}
                onDragEnd={() => {
                  window.setTimeout(() => {
                    draggedUnassignedJobRef.current = null;
                  }, 0);
                }}
                className="h-52 shrink-0 cursor-grab active:cursor-grabbing"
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
                  showPriorityAndDueDate
                />
              </div>
            ))}
          </div>
        )}
        {hasMounted && unassignedLastPage > 1 && (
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
        onJobAdded={refreshCalendar}
      />
      {detailMoment && (
        <AddMomentDialog
          moment={detailMoment}
          trigger={<span className="hidden" />}
          onMomentChange={saveMoment}
          onMomentRemove={removeMoment}
        />
      )}
    </PageShell>
  );
}

function CalendarSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl bg-card p-3 craft-shadow sm:p-4">
      <div className="grid grid-cols-[3.5rem_repeat(5,minmax(0,1fr))] gap-2">
        <span />
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton
            key={index}
            variant="line"
            className="h-7 rounded-full"
          />
        ))}
      </div>
      <div className="mt-2 grid grid-cols-[3.5rem_repeat(5,minmax(0,1fr))] gap-2">
        <div className="space-y-2">
          {Array.from({ length: 10 }).map((_, index) => (
            <Skeleton
              key={index}
              variant="line"
              className="h-15"
            />
          ))}
        </div>
        {Array.from({ length: 5 }).map((_, column) => (
          <div
            key={column}
            className="space-y-2"
          >
            {Array.from({ length: 10 }).map((_, row) => (
              <Skeleton
                key={row}
                variant="row"
                className="h-15"
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
