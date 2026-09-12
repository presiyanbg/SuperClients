import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Maximize2, Minimize2 } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { JobsCalendar } from "@/components/JobsCalendar";
import { JobsMonthCalendar } from "@/components/JobsMonthCalendar";
import { JobStickCard } from "@/components/JobStickCard";
import { JobDetailSheet } from "@/components/JobDetailSheet";
import { AddJobDialog } from "@/components/AddJobDialog";
import { AddMomentDialog } from "@/components/AddMomentDialog";
import { useJobs } from "@/context/jobs-context";
import { useAuth } from "@/context/auth-context";
import {
  fetchCalendarJobsRange,
  fetchUnassignedJobs,
  getMomentsRange,
  createMoment,
  deleteMoment,
  updateMoment,
  updateJobApi,
  type MomentPayload,
} from "@/lib/api";
import { getCurrentWeekStart, getWeekDays, type Job } from "@/data/jobs";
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type CalendarView = "day" | "week" | "month";

function addDays(dateString: string, days: number) {
  const date = new Date(`${dateString}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function monthEnd(month: string) {
  const date = new Date(`${month}-01T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + 1, 0);
  return date.getTime();
}

function dateFromTimestamp(timestamp: number) {
  return new Date(timestamp).toISOString().slice(0, 10);
}

function timeToHour(time: string | undefined, fallback: number) {
  if (!time) return fallback;
  const [hours, minutes] = time.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return fallback;
  return hours + minutes / 60;
}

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
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [hasMounted, setHasMounted] = useState(false);
  const [selectedWeekStart, setSelectedWeekStart] =
    useState(getCurrentWeekStart);
  const [view, setView] = useState<CalendarView>("week");
  const [isExpanded, setIsExpanded] = useState(false);
  const [unassignedPage, setUnassignedPage] = useState(1);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [detailJob, setDetailJob] = useState<Job | null>(null);
  const [detailMoment, setDetailMoment] = useState<Moment | null>(null);
  const [overworkBlocked, setOverworkBlocked] = useState(false);
  const draggedUnassignedJobRef = useRef<string | null>(null);
  const weekStart = getCurrentWeekStart(
    new Date(`${selectedWeekStart}T12:00:00`),
  );
  const selectedWeekDays = getWeekDays(weekStart);
  const calendarStartHour = timeToHour(user?.calendarStartTime, 8);
  const calendarEndHour = timeToHour(user?.calendarEndTime, 17);
  const maxDailyWorkHours = user?.maxDailyWorkHours ?? 8;
  const selectedDay = {
    date: selectedWeekStart,
    label: new Date(`${selectedWeekStart}T00:00:00`).toLocaleDateString(
      undefined,
      { weekday: "long" },
    ),
    short: new Date(`${selectedWeekStart}T00:00:00`).toLocaleDateString(
      undefined,
      { weekday: "short", day: "numeric" },
    ),
  };
  const month = selectedWeekStart.slice(0, 7);
  const shortMonth = new Date(
    `${selectedWeekStart}T00:00:00`,
  ).toLocaleDateString(undefined, { month: "short" });
  const range =
    view === "day"
      ? { from: selectedWeekStart, to: selectedWeekStart }
      : view === "month"
        ? { from: `${month}-01`, to: dateFromTimestamp(monthEnd(month)) }
        : { from: weekStart, to: addDays(weekStart, 4) };
  const calendarQueryKey = queryKeys.jobs.calendarRange(range.from, range.to);
  const momentsQueryKey = queryKeys.momentsRange(range.from, range.to);
  const visibleDays = view === "day" ? [selectedDay] : selectedWeekDays;
  const calendarJobsQuery = useQuery(
    cachedQueryOptions("calendar", {
      queryKey: calendarQueryKey,
      queryFn: () => fetchCalendarJobsRange(range.from, range.to),
    }),
  );
  const momentsQuery = useQuery(
    cachedQueryOptions("calendar", {
      queryKey: momentsQueryKey,
      queryFn: () => getMomentsRange(range.from, range.to),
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
    queryClient.setQueryData<Job[]>(calendarQueryKey, (current = []) =>
      updater(current),
    );
  };
  const updateCalendarMoments = (updater: (current: Moment[]) => Moment[]) => {
    queryClient.setQueryData<Moment[]>(momentsQueryKey, (current = []) =>
      updater(current),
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
  const exceedsDailyWorkLimit = (
    jobId: string,
    date: string,
    duration: number,
  ) => {
    const scheduledHours = calendarJobs
      .filter(
        (job) =>
          job.id !== jobId && job.scheduledDate === date && job.hour !== null,
      )
      .reduce((total, job) => total + Math.max(0.5, job.duration), 0);
    return scheduledHours + Math.max(0.5, duration) > maxDailyWorkHours;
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
    if (exceedsDailyWorkLimit(jobId, date, job.duration)) {
      setOverworkBlocked(true);
      return;
    }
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
      queryKey: calendarQueryKey,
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
    if (exceedsDailyWorkLimit(jobId, date, duration)) {
      setOverworkBlocked(true);
      return;
    }
    const previousCalendar = calendarJobs;
    void queryClient.cancelQueries({
      queryKey: calendarQueryKey,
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
      queryKey: calendarQueryKey,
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
          queryKey: calendarQueryKey,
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
    void queryClient.cancelQueries({ queryKey: momentsQueryKey });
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
    void queryClient.cancelQueries({ queryKey: momentsQueryKey });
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
      void queryClient.cancelQueries({ queryKey: momentsQueryKey });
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
    void queryClient.cancelQueries({ queryKey: momentsQueryKey });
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
    void queryClient.cancelQueries({ queryKey: momentsQueryKey });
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

  const shiftCalendar = (amount: number) => {
    if (view === "month") {
      const date = new Date(`${selectedWeekStart}T00:00:00Z`);
      date.setUTCMonth(date.getUTCMonth() + amount);
      setSelectedWeekStart(date.toISOString().slice(0, 10));
      return;
    }
    setSelectedWeekStart(addDays(selectedWeekStart, amount));
  };

  return (
    <PageShell
      title="Calendar"
      subtitle={
        view === "month" ? "Monthly schedule." : "Working hours schedule."
      }
      contentClassName={
        isExpanded ? "px-3 py-3 sm:px-4 sm:py-3 md:pb-0" : "md:pb-0"
      }
      hideHeader={isExpanded}
    >
      <div
        className={
          isExpanded
            ? "grid h-[calc(100dvh-2rem)] grid-rows-[minmax(0,1fr)_auto] gap-3 pb-2 transition-[height] duration-500 ease-in-out sm:gap-4"
            : "grid h-[calc(100dvh-13rem)] grid-rows-[minmax(0,1fr)_auto] gap-3 pb-2 transition-[height] duration-500 ease-in-out sm:h-[calc(100dvh-15rem)] sm:gap-4 md:h-[calc(100dvh-9rem)]"
        }
      >
        <section
          aria-label="Job calendar"
          className="relative flex min-h-0 min-w-0 flex-col"
        >
          <div
            className={
              isExpanded
                ? "mb-3 flex justify-end gap-2 transition-all duration-500 ease-in-out md:absolute md:top-2 md:right-0 md:z-10"
                : "mb-3 flex justify-end gap-3 transition-all duration-500 ease-in-out"
            }
          >
            <button
              type="button"
              title={isExpanded ? "Exit expanded calendar" : "Expand calendar"}
              aria-label={
                isExpanded ? "Exit expanded calendar" : "Expand calendar"
              }
              onClick={() => setIsExpanded((expanded) => !expanded)}
              className={
                isExpanded
                  ? "grid h-8 w-8 place-items-center rounded-full bg-card text-muted-foreground craft-shadow transition-all duration-500 ease-in-out hover:bg-accent hover:text-foreground"
                  : "grid h-10 w-10 place-items-center rounded-full bg-card text-muted-foreground craft-shadow transition-all duration-500 ease-in-out hover:bg-accent hover:text-foreground"
              }
            >
              {isExpanded ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>

            <AddJobDialog
              compact={isExpanded}
              onJobAdded={async () => {
                await refreshCalendar();
              }}
            />
            <AddMomentDialog
              compact={isExpanded}
              onMomentChange={saveMoment}
            />
          </div>
          <div
            className={
              isExpanded
                ? "mb-3 flex items-center gap-2 transition-all duration-500 ease-in-out md:pr-[18rem]"
                : "mb-3 flex items-center justify-between gap-3 transition-all duration-500 ease-in-out"
            }
          >
            <button
              type="button"
              title={`Previous ${view}`}
              aria-label={`Previous ${view}`}
              onClick={() =>
                shiftCalendar(view === "month" ? -1 : view === "week" ? -7 : -1)
              }
              className={
                isExpanded
                  ? "grid h-8 w-8 place-items-center rounded-full bg-card text-muted-foreground craft-shadow hover:bg-accent"
                  : "grid h-9 w-9 place-items-center rounded-full bg-card text-muted-foreground craft-shadow hover:bg-accent"
              }
            >
              <ChevronLeft className={isExpanded ? "h-3.5 w-3.5" : "h-4 w-4"} />
            </button>
            <div
              className={`flex min-w-0 flex-col items-center ${isExpanded ? "gap-1" : "gap-2"}`}
            >
              <span
                className={
                  isExpanded ? "text-xs font-semibold" : "text-sm font-semibold"
                }
              >
                {view === "month"
                  ? new Date(`${month}-01T00:00:00`).toLocaleDateString(
                    undefined,
                    { month: "short", year: "numeric" },
                  )
                  : view === "day"
                    ? `${shortMonth} · ${selectedDay.short}`
                    : `${shortMonth} · ${selectedWeekDays[0]?.short} – ${selectedWeekDays[4]?.short}`}
              </span>

              <Tabs
                value={view}
                onValueChange={(nextView) => setView(nextView as CalendarView)}
              >
                <TabsList className={isExpanded ? "h-7" : "h-8"}>
                  <TabsTrigger
                    value="day"
                    className={
                      isExpanded ? "px-1.5 text-[11px]" : "px-2 text-xs"
                    }
                  >
                    Day
                  </TabsTrigger>
                  <TabsTrigger
                    value="week"
                    className={
                      isExpanded ? "px-1.5 text-[11px]" : "px-2 text-xs"
                    }
                  >
                    Week
                  </TabsTrigger>
                  <TabsTrigger
                    value="month"
                    className={
                      isExpanded ? "px-1.5 text-[11px]" : "px-2 text-xs"
                    }
                  >
                    Month
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
            <button
              type="button"
              title={`Next ${view}`}
              aria-label={`Next ${view}`}
              onClick={() =>
                shiftCalendar(view === "month" ? 1 : view === "week" ? 7 : 1)
              }
              className={
                isExpanded
                  ? "grid h-8 w-8 place-items-center rounded-full bg-card text-muted-foreground craft-shadow hover:bg-accent"
                  : "grid h-9 w-9 place-items-center rounded-full bg-card text-muted-foreground craft-shadow hover:bg-accent"
              }
            >
              <ChevronRight
                className={isExpanded ? "h-3.5 w-3.5" : "h-4 w-4"}
              />
            </button>
          </div>
          <div className="min-h-0 flex-1">
            {calendarLoading ? (
              <CalendarSkeleton
                columns={view === "month" ? 7 : visibleDays.length}
              />
            ) : view === "month" ? (
              <JobsMonthCalendar
                month={month}
                jobs={calendarJobs}
                moments={calendarMoments}
                activeJobId={activeJobId}
                activeMomentId={detailMoment?.id || null}
                onSelect={select}
                onSelectMoment={selectMoment}
                onScroll={() => setIsExpanded(true)}
              />
            ) : (
              <JobsCalendar
                jobs={calendarJobs}
                unassignedJobs={unassignedJobs}
                moments={calendarMoments}
                weekDays={visibleDays}
                activeJobId={activeJobId}
                activeMomentId={detailMoment?.id || null}
                onSelect={select}
                onSelectMoment={selectMoment}
                onToggleDone={toggleDone}
                onMove={move}
                onMoveMoment={moveMoment}
                onResize={resize}
                onResizeMoment={resizeMoment}
                onScroll={() => setIsExpanded(true)}
                startHour={calendarStartHour}
                endHour={calendarEndHour}
              />
            )}
          </div>
        </section>

        <section
          aria-label="Unassigned weekly jobs"
          className="flex min-w-0 shrink-0 flex-col overflow-hidden rounded-2xl bg-card p-2 craft-shadow sm:rounded-3xl sm:p-3"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-[10px] font-bold tracking-[0.04em] sm:text-xs">
              Unassigned jobs
            </h2>
            <span className="hidden text-xs text-muted-foreground lg:inline">
              {hasMounted ? unassignedTotal : 0} jobs
            </span>
          </div>
          {unassignedLoading ? (
            <div className="mt-2 flex h-32 gap-2 overflow-hidden pb-1">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton
                  key={index}
                  variant="box"
                  className="h-full w-28 shrink-0"
                />
              ))}
            </div>
          ) : unassignedJobs.length === 0 ? (
            <p className="mt-3 text-xs text-muted-foreground">
              No unassigned jobs.
            </p>
          ) : (
            <div className="unassigned-jobs-scroll mt-2 flex h-32 gap-2 overflow-x-scroll overflow-y-hidden pb-3">
              {unassignedJobs.map((job) => (
                <div
                  key={job.id}
                  onPointerDown={(event) => {
                    event.currentTarget.setPointerCapture(event.pointerId);
                    window.dispatchEvent(
                      new CustomEvent("calendar-unassigned-drag", {
                        detail: {
                          phase: "start",
                          id: job.id,
                          pointerId: event.pointerId,
                          clientX: event.clientX,
                          clientY: event.clientY,
                        },
                      }),
                    );
                  }}
                  onPointerMove={(event) => {
                    if (!event.currentTarget.hasPointerCapture(event.pointerId))
                      return;
                    draggedUnassignedJobRef.current = job.id;
                    window.dispatchEvent(
                      new CustomEvent("calendar-unassigned-drag", {
                        detail: {
                          phase: "move",
                          id: job.id,
                          pointerId: event.pointerId,
                          clientX: event.clientX,
                          clientY: event.clientY,
                        },
                      }),
                    );
                  }}
                  onPointerUp={(event) => {
                    if (!event.currentTarget.hasPointerCapture(event.pointerId))
                      return;
                    window.dispatchEvent(
                      new CustomEvent("calendar-unassigned-drag", {
                        detail: {
                          phase: "end",
                          id: job.id,
                          pointerId: event.pointerId,
                          clientX: event.clientX,
                          clientY: event.clientY,
                        },
                      }),
                    );
                    window.setTimeout(() => {
                      draggedUnassignedJobRef.current = null;
                    }, 0);
                  }}
                  className="h-full shrink-0 touch-none cursor-grab active:cursor-grabbing"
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
                    compact
                  />
                </div>
              ))}
            </div>
          )}
          {hasMounted && unassignedLastPage > 1 && (
            <Pagination className="mt-1 justify-center">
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
                  <span className="hidden px-1 text-[10px] text-muted-foreground lg:inline">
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
      </div>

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
      <AlertDialog
        open={overworkBlocked}
        onOpenChange={setOverworkBlocked}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Daily work limit reached
            </AlertDialogTitle>

            <AlertDialogDescription>
              Your calendar settings prevent scheduling more work on this day.
              The change has been reverted.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogAction>
              OK
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageShell>
  );
}

function CalendarSkeleton({ columns }: { columns: number }) {
  return (
    <div className="h-full min-h-0 overflow-hidden rounded-3xl bg-card p-3 craft-shadow sm:p-4">
      <div
        className="grid gap-2"
        style={{
          gridTemplateColumns: `3.5rem repeat(${columns}, minmax(0, 1fr))`,
        }}
      >
        <span />
        {Array.from({ length: columns }).map((_, index) => (
          <Skeleton
            key={index}
            variant="line"
            className="h-7 rounded-full"
          />
        ))}
      </div>
      <div
        className="mt-2 grid gap-2"
        style={{
          gridTemplateColumns: `3.5rem repeat(${columns}, minmax(0, 1fr))`,
        }}
      >
        <div className="space-y-2">
          {Array.from({ length: 10 }).map((_, index) => (
            <Skeleton
              key={index}
              variant="line"
              className="h-15"
            />
          ))}
        </div>
        {Array.from({ length: columns }).map((_, column) => (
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
