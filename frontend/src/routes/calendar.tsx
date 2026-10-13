import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Maximize2, Minimize2 } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { TasksCalendar } from "@/components/TasksCalendar";
import { TasksMonthCalendar } from "@/components/TasksMonthCalendar";
import { TaskStickCard } from "@/components/TaskStickCard";
import { TaskDetailSheet } from "@/components/TaskDetailSheet";
import { TaskCompletionDialog } from "@/components/TaskCompletionDialog";
import { AddTaskDialog } from "@/components/AddTaskDialog";
import { AddMomentDialog } from "@/components/AddMomentDialog";
import { useTasks } from "@/context/tasks-context";
import { useAuth } from "@/context/auth-context";
import {
  fetchCalendarTasksRange,
  fetchUnassignedTasks,
  getMomentsRange,
  createMoment,
  deleteMoment,
  updateMoment,
  updateTaskOccurrenceApi,
  type MomentPayload,
} from "@/lib/api";
import {
  getCurrentWeekStart,
  getWeekDays,
  MINIMUM_TASK_DURATION_HOURS,
  type Task,
} from "@/data/tasks";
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
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Switch } from "@/components/ui/switch";

const WEEKEND_STORAGE_KEY = "stickly-calendar-show-weekends";

type CalendarView = "day" | "week" | "month";
type CalendarDraft = {
  id: string;
  type: "task" | "moment";
  title: string;
  clientId: string;
  date: string;
  hour: number;
  duration: number;
};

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

function nextAvailableStart(
  date: string,
  requestedHour: number,
  tasks: Task[],
  moments: Moment[],
) {
  let candidate = Math.round(requestedHour * 12) / 12;
  const scheduledItems = [...tasks, ...moments].filter(
    (item) => item.scheduledDate === date && item.hour !== null,
  );

  while (true) {
    const overlappingEnds = scheduledItems
      .filter((item) => {
        const end = item.hour! + item.duration;
        return item.hour! <= candidate && end > candidate + 0.0001;
      })
      .map((item) => item.hour! + item.duration);
    if (overlappingEnds.length === 0) return candidate;
    candidate = Math.ceil(Math.max(...overlappingEnds) * 12 - 0.0001) / 12;
  }
}

export const Route = createFileRoute("/calendar")({
  head: () => ({
    meta: [
      { title: "Calendar — Stickly Client Manager" },
      {
        name: "description",
        content: "A weekly working-hours calendar of scheduled tasks.",
      },
      { property: "og:title", content: "Calendar — Stickly Client Manager" },
      {
        property: "og:description",
        content: "Schedule tasks across the week.",
      },
    ],
  }),
  component: TasksPage,
});

function TasksPage() {
  const [openMomentFromHash, setOpenMomentFromHash] = useState(false);
  const { moveTask, resizeTask } = useTasks();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [hasMounted, setHasMounted] = useState(false);
  const [selectedWeekStart, setSelectedWeekStart] =
    useState(getCurrentWeekStart);
  const [view, setView] = useState<CalendarView>("week");
  const [isExpanded, setIsExpanded] = useState(false);
  const [showWeekends, setShowWeekends] = useState(true);
  const [unassignedPage, setUnassignedPage] = useState(1);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [detailTask, setDetailTask] = useState<Task | null>(null);
  const [completionTask, setCompletionTask] = useState<Task | null>(null);
  const [detailMoment, setDetailMoment] = useState<Moment | null>(null);
  const [overworkBlocked, setOverworkBlocked] = useState(false);
  const [newEntrySlot, setNewEntrySlot] = useState<{
    date: string;
    hour: number;
  } | null>(null);
  const [newEntryType, setNewEntryType] = useState<"task" | "moment" | null>(
    null,
  );
  const [calendarDraft, setCalendarDraft] = useState<CalendarDraft | null>(
    null,
  );
  const draggedUnassignedTaskRef = useRef<string | null>(null);
  const choosingNewEntryRef = useRef(false);
  const weekStart = getCurrentWeekStart(
    new Date(`${selectedWeekStart}T12:00:00`),
  );
  const selectedWeekDays = getWeekDays(weekStart, showWeekends);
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

  useEffect(() => {
    setOpenMomentFromHash(window.location.hash === "#new-moment");
  }, []);
  const month = selectedWeekStart.slice(0, 7);
  const shortMonth = new Date(
    `${selectedWeekStart}T00:00:00`,
  ).toLocaleDateString(undefined, { month: "short" });
  const range =
    view === "day"
      ? { from: selectedWeekStart, to: selectedWeekStart }
      : view === "month"
        ? { from: `${month}-01`, to: dateFromTimestamp(monthEnd(month)) }
        : { from: weekStart, to: addDays(weekStart, 6) };
  const calendarQueryKey = queryKeys.tasks.calendarRange(range.from, range.to);
  const momentsQueryKey = queryKeys.momentsRange(range.from, range.to);
  const visibleDays = view === "day" ? [selectedDay] : selectedWeekDays;
  const calendarTasksQuery = useQuery(
    cachedQueryOptions("calendar", {
      queryKey: calendarQueryKey,
      queryFn: () => fetchCalendarTasksRange(range.from, range.to),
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
      queryKey: queryKeys.tasks.unassigned(unassignedPage),
      queryFn: () => fetchUnassignedTasks(unassignedPage),
    }),
  );
  const calendarTasks: Task[] = calendarTasksQuery.data || [];
  const calendarMoments: Moment[] = momentsQuery.data || [];
  const draftTask: Task | null =
    calendarDraft?.type === "task"
      ? {
          id: calendarDraft.id,
          clientId: calendarDraft.clientId,
          number: 0,
          title: calendarDraft.title,
          info: "",
          status: "in_progress",
          scheduledDate: calendarDraft.date,
          dueDate: calendarDraft.date,
          hour: calendarDraft.hour,
          duration: calendarDraft.duration,
        }
      : null;
  const draftMoment: Moment | null =
    calendarDraft?.type === "moment"
      ? {
          id: calendarDraft.id,
          title: calendarDraft.title,
          info: "",
          scheduledDate: calendarDraft.date,
          hour: calendarDraft.hour,
          duration: calendarDraft.duration,
        }
      : null;
  const displayedCalendarTasks = draftTask
    ? [...calendarTasks, draftTask]
    : calendarTasks;
  const displayedCalendarMoments = draftMoment
    ? [...calendarMoments, draftMoment]
    : calendarMoments;
  const unassignedTasks: Task[] = unassignedQuery.data?.tasks || [];
  const unassignedLastPage = unassignedQuery.data?.lastPage || 1;
  const unassignedTotal = unassignedQuery.data?.total || 0;
  const calendarLoading =
    !hasMounted ||
    (calendarTasksQuery.isPending && calendarTasksQuery.data === undefined) ||
    (momentsQuery.isPending && momentsQuery.data === undefined);
  const unassignedLoading =
    !hasMounted ||
    (unassignedQuery.isPending && unassignedQuery.data === undefined);

  useEffect(() => {
    setHasMounted(true);
    const stored = window.localStorage.getItem(WEEKEND_STORAGE_KEY);
    if (stored !== null) setShowWeekends(stored !== "false");
  }, []);

  useEffect(() => {
    if (hasMounted) {
      window.localStorage.setItem(WEEKEND_STORAGE_KEY, String(showWeekends));
    }
  }, [hasMounted, showWeekends]);

  const updateCalendarTasks = (updater: (current: Task[]) => Task[]) => {
    queryClient.setQueryData<Task[]>(calendarQueryKey, (current = []) =>
      updater(current),
    );
  };
  const updateCalendarMoments = (updater: (current: Moment[]) => Moment[]) => {
    queryClient.setQueryData<Moment[]>(momentsQueryKey, (current = []) =>
      updater(current),
    );
  };
  const updateUnassignedTasks = (updater: (current: Task[]) => Task[]) => {
    queryClient.setQueryData<Awaited<ReturnType<typeof fetchUnassignedTasks>>>(
      queryKeys.tasks.unassigned(unassignedPage),
      (current) => ({
        ...(current || {
          tasks: [],
          currentPage: unassignedPage,
          lastPage: 1,
          total: 0,
        }),
        tasks: updater(current?.tasks || []),
      }),
    );
  };
  const updateTaskDraft = useCallback(
    (draft: {
      title: string;
      clientId: string;
      scheduledDate: string;
      hour: number | null;
      duration: number;
    }) => {
      setCalendarDraft((current) =>
        current?.type === "task" && draft.hour !== null
          ? {
              ...current,
              title: draft.title,
              clientId: draft.clientId,
              date: draft.scheduledDate,
              hour: draft.hour,
              duration: draft.duration,
            }
          : current,
      );
    },
    [],
  );
  const updateMomentDraft = useCallback(
    (draft: {
      title: string;
      scheduledDate: string;
      hour: number | null;
      duration: number;
    }) => {
      setCalendarDraft((current) =>
        current?.type === "moment" && draft.hour !== null
          ? {
              ...current,
              title: draft.title,
              date: draft.scheduledDate,
              hour: draft.hour,
              duration: draft.duration,
            }
          : current,
      );
    },
    [],
  );
  const exceedsDailyWorkLimit = (
    taskId: string,
    date: string,
    duration: number,
  ) => {
    const scheduledHours = calendarTasks
      .filter(
        (task) =>
          task.id !== taskId && task.scheduledDate === date && task.hour !== null,
      )
      .reduce(
        (total, task) =>
          total + Math.max(MINIMUM_TASK_DURATION_HOURS, task.duration),
        0,
      );
    return (
      scheduledHours + Math.max(MINIMUM_TASK_DURATION_HOURS, duration) >
      maxDailyWorkHours
    );
  };
  const refreshCalendar = async () => {
    await Promise.all([
      calendarTasksQuery.refetch(),
      momentsQuery.refetch(),
      unassignedQuery.refetch(),
    ]);
  };

  const select = (task: Task) => {
    if (calendarDraft?.id === task.id) return;
    setActiveTaskId(task.id);
    setDetailTask(task);
  };

  const selectMoment = (moment: Moment) => {
    if (calendarDraft?.id === moment.id) return;
    setDetailMoment(moment);
  };

  const move = (
    taskId: string,
    date: string,
    hour: number,
    fromUnassigned = false,
  ) => {
    if (calendarDraft?.type === "task" && calendarDraft.id === taskId) {
      setCalendarDraft((current) =>
        current ? { ...current, date, hour } : current,
      );
      setNewEntrySlot({ date, hour });
      return;
    }
    const task = [...calendarTasks, ...unassignedTasks].find(
      (item) => item.id === taskId,
    );
    if (!task) return;
    if (exceedsDailyWorkLimit(taskId, date, task.duration)) {
      setOverworkBlocked(true);
      return;
    }
    const previousCalendar = calendarTasks;
    const previousUnassigned = unassignedTasks;
    const movedTask = {
      ...task,
      scheduledDate: date,
      hour,
      status:
        fromUnassigned && task.status === "not_started"
          ? "in_progress"
          : task.status,
    };
    void queryClient.cancelQueries({
      queryKey: calendarQueryKey,
    });
    void queryClient.cancelQueries({
      queryKey: queryKeys.tasks.unassigned(unassignedPage),
    });
    updateCalendarTasks((current) => {
      const hasTask = current.some((item) => item.id === taskId);
      return hasTask
        ? current.map((item) => (item.id === taskId ? movedTask : item))
        : [...current, movedTask];
    });
    updateUnassignedTasks((current) =>
      current.filter((item) => item.id !== taskId),
    );
    void moveTask(taskId, date, hour, fromUnassigned).catch(() => {
      updateCalendarTasks(() => previousCalendar);
      updateUnassignedTasks(() => previousUnassigned);
      toast.error("Couldn’t move the task. It has been restored.");
    });
    setActiveTaskId(taskId);
  };

  const resize = (
    taskId: string,
    date: string,
    hour: number,
    duration: number,
  ) => {
    if (calendarDraft?.type === "task" && calendarDraft.id === taskId) {
      if (exceedsDailyWorkLimit(taskId, date, duration)) {
        setOverworkBlocked(true);
        return;
      }
      setCalendarDraft((current) =>
        current ? { ...current, date, hour, duration } : current,
      );
      setNewEntrySlot({ date, hour });
      return;
    }
    if (exceedsDailyWorkLimit(taskId, date, duration)) {
      setOverworkBlocked(true);
      return;
    }
    const previousCalendar = calendarTasks;
    void queryClient.cancelQueries({
      queryKey: calendarQueryKey,
    });
    updateCalendarTasks((current) =>
      current.map((item) =>
        item.id === taskId
          ? { ...item, scheduledDate: date, hour, duration }
          : item,
      ),
    );
    void resizeTask(taskId, date, hour, duration).catch(() => {
      updateCalendarTasks(() => previousCalendar);
      toast.error("Couldn’t resize the task. It has been restored.");
    });
    setActiveTaskId(taskId);
  };

  const toggleDone = (task: Task) => {
    if (calendarDraft?.id === task.id) return;
    if (task.hour === null) return;

    const previousCalendar = calendarTasks;
    const previousDetailTask = detailTask;
    const status = task.status === "done" ? "in_progress" : "done";

    if (status === "done") {
      setCompletionTask(task);
    }

    void queryClient.cancelQueries({
      queryKey: calendarQueryKey,
    });
    updateCalendarTasks((current) =>
      current.map((item) => (item.id === task.id ? { ...item, status } : item)),
    );
    setDetailTask((current) =>
      current?.id === task.id ? { ...current, status } : current,
    );

    void updateTaskOccurrenceApi(task.id, { status })
      .then(() =>
        queryClient.invalidateQueries({
          queryKey: calendarQueryKey,
        }),
      )
      .catch(() => {
        updateCalendarTasks(() => previousCalendar);
        setDetailTask(previousDetailTask);
        toast.error("Couldn’t update the task status. It has been restored.");
      });
  };

  const moveMoment = (momentId: string, date: string, hour: number) => {
    if (calendarDraft?.type === "moment" && calendarDraft.id === momentId) {
      setCalendarDraft((current) =>
        current ? { ...current, date, hour } : current,
      );
      setNewEntrySlot({ date, hour });
      return;
    }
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
      .then(() =>
        Promise.all([
          queryClient.invalidateQueries({ queryKey: ["moments"] }),
          queryClient.invalidateQueries({ queryKey: queryKeys.balance }),
        ]),
      )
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
    if (calendarDraft?.type === "moment" && calendarDraft.id === momentId) {
      setCalendarDraft((current) =>
        current ? { ...current, date, hour, duration } : current,
      );
      setNewEntrySlot({ date, hour });
      return;
    }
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
      .then(() =>
        Promise.all([
          queryClient.invalidateQueries({ queryKey: ["moments"] }),
          queryClient.invalidateQueries({ queryKey: queryKeys.balance }),
        ]),
      )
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
        .then(() =>
          Promise.all([
            queryClient.invalidateQueries({ queryKey: ["moments"] }),
            queryClient.invalidateQueries({ queryKey: queryKeys.balance }),
          ]),
        )
        .catch((error) => {
          updateCalendarMoments(() => previousMoments);
          toast.error("Couldn’t save the moment. It has been restored.");
          throw error;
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
        void Promise.all([
          queryClient.invalidateQueries({ queryKey: ["moments"] }),
          queryClient.invalidateQueries({ queryKey: queryKeys.balance }),
        ]);
      })
      .catch((error) => {
        updateCalendarMoments((current) =>
          current.filter((item) => item.id !== temporaryMoment.id),
        );
        toast.error("Couldn’t add the moment. It has been removed.");
        throw error;
      });
  };

  const removeMoment = (moment: Moment) => {
    const previousMoments = calendarMoments;
    void queryClient.cancelQueries({ queryKey: momentsQueryKey });
    updateCalendarMoments((current) =>
      current.filter((item) => item.id !== moment.id),
    );
    return deleteMoment(moment.id)
      .then(() =>
        Promise.all([
          queryClient.invalidateQueries({ queryKey: ["moments"] }),
          queryClient.invalidateQueries({ queryKey: queryKeys.balance }),
        ]),
      )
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
          aria-label="Task calendar"
          className="relative flex min-h-0 min-w-0 flex-col"
        >
          <div
            className={
              isExpanded
                ? "mb-3 flex justify-end gap-2 transition-all duration-500 ease-in-out md:absolute md:top-2 md:right-0 md:z-10"
                : "mb-3 flex justify-end gap-3 transition-all duration-500 ease-in-out"
            }
          >
            <label className="flex items-center gap-2 rounded-full bg-card px-3 text-xs font-semibold craft-shadow">
              <Switch
                aria-label="Show weekends"
                checked={showWeekends}
                onCheckedChange={setShowWeekends}
              />
              Weekends
            </label>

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

            <AddTaskDialog
              compact={isExpanded}
              onTaskAdded={async () => {
                await refreshCalendar();
              }}
            />
            <AddMomentDialog
              compact={isExpanded}
              initialOpen={openMomentFromHash}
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
                    : `${shortMonth} · ${selectedWeekDays[0]?.short} – ${selectedWeekDays.at(-1)?.short}`}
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
              <TasksMonthCalendar
                month={month}
                tasks={calendarTasks}
                moments={calendarMoments}
                activeTaskId={activeTaskId}
                activeMomentId={detailMoment?.id || null}
                onSelect={select}
                onSelectMoment={selectMoment}
                onScroll={() => setIsExpanded(true)}
                showWeekends={showWeekends}
              />
            ) : (
              <TasksCalendar
                tasks={displayedCalendarTasks}
                unassignedTasks={unassignedTasks}
                moments={displayedCalendarMoments}
                weekDays={visibleDays}
                activeTaskId={draftTask?.id || activeTaskId}
                activeMomentId={draftMoment?.id || detailMoment?.id || null}
                draftItemId={calendarDraft?.id}
                onSelect={select}
                onSelectMoment={selectMoment}
                onToggleDone={toggleDone}
                onMove={move}
                onMoveMoment={moveMoment}
                onResize={resize}
                onResizeMoment={resizeMoment}
                onEmptySlot={(date, hour) =>
                  setNewEntrySlot({
                    date,
                    hour: nextAvailableStart(
                      date,
                      hour,
                      calendarTasks,
                      calendarMoments,
                    ),
                  })
                }
                onScroll={() => setIsExpanded(true)}
                startHour={calendarStartHour}
                endHour={calendarEndHour}
              />
            )}
          </div>
        </section>

        <section
          aria-label="Unassigned weekly tasks"
          className="flex min-w-0 shrink-0 flex-col overflow-hidden rounded-2xl bg-card p-2 craft-shadow sm:rounded-3xl sm:p-3"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-[10px] font-bold tracking-[0.04em] sm:text-xs">
              Unassigned tasks
            </h2>
            <span className="hidden text-xs text-muted-foreground lg:inline">
              {hasMounted ? unassignedTotal : 0} tasks
            </span>
          </div>
          {unassignedLoading ? (
            <div className="mt-2 flex h-40 gap-3 overflow-hidden pb-1">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton
                  key={index}
                  variant="box"
                  className="h-full w-44 shrink-0"
                />
              ))}
            </div>
          ) : unassignedTasks.length === 0 ? (
            <p className="mt-3 text-xs text-muted-foreground">
              No unassigned tasks.
            </p>
          ) : (
            <div className="unassigned-tasks-scroll mt-2 flex h-40 gap-3 overflow-x-scroll overflow-y-hidden pb-3">
              {unassignedTasks.map((task) => (
                <div
                  key={task.id}
                  data-testid="unassigned-task-card"
                  onPointerDown={(event) => {
                    event.currentTarget.setPointerCapture(event.pointerId);
                    window.dispatchEvent(
                      new CustomEvent("calendar-unassigned-drag", {
                        detail: {
                          phase: "start",
                          id: task.id,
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
                    draggedUnassignedTaskRef.current = task.id;
                    window.dispatchEvent(
                      new CustomEvent("calendar-unassigned-drag", {
                        detail: {
                          phase: "move",
                          id: task.id,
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
                          id: task.id,
                          pointerId: event.pointerId,
                          clientX: event.clientX,
                          clientY: event.clientY,
                        },
                      }),
                    );
                    window.setTimeout(() => {
                      draggedUnassignedTaskRef.current = null;
                    }, 0);
                  }}
                  className="h-full shrink-0 touch-none cursor-grab active:cursor-grabbing"
                >
                  <TaskStickCard
                    task={task}
                    active={activeTaskId === task.id}
                    onSelect={(selectedTask) => {
                      if (draggedUnassignedTaskRef.current === selectedTask.id) {
                        draggedUnassignedTaskRef.current = null;
                        return;
                      }
                      select(selectedTask);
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

      <TaskDetailSheet
        task={detailTask}
        onOpenChange={(o) => !o && setDetailTask(null)}
        onTaskAdded={refreshCalendar}
      />

      <TaskCompletionDialog
        task={completionTask}
        onOpenChange={(open) => !open && setCompletionTask(null)}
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
        open={newEntrySlot !== null && newEntryType === null}
        onOpenChange={(open) => {
          if (!open && !choosingNewEntryRef.current) setNewEntrySlot(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Add to this time
            </AlertDialogTitle>

            <AlertDialogDescription>
              Choose what you want to schedule for this date and time.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter className="flex-row justify-between gap-2 sm:justify-between sm:space-x-0">
            <div className="flex gap-2">
              <AlertDialogAction
                onClick={() => {
                  if (!newEntrySlot) return;
                  choosingNewEntryRef.current = true;
                  setNewEntryType("task");
                  setCalendarDraft({
                    id: "calendar-draft-task",
                    type: "task",
                    title: "New task",
                    clientId: "",
                    date: newEntrySlot.date,
                    hour: newEntrySlot.hour,
                    duration: Math.min(1, maxDailyWorkHours),
                  });
                }}
              >
                Add task
              </AlertDialogAction>

              <AlertDialogAction
                onClick={() => {
                  if (!newEntrySlot) return;
                  choosingNewEntryRef.current = true;
                  setNewEntryType("moment");
                  setCalendarDraft({
                    id: "calendar-draft-moment",
                    type: "moment",
                    title: "New moment",
                    clientId: "",
                    date: newEntrySlot.date,
                    hour: newEntrySlot.hour,
                    duration: 1,
                  });
                }}
              >
                Add moment
              </AlertDialogAction>
            </div>

            <AlertDialogCancel>
              Cancel
            </AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {calendarDraft?.type === "task" && newEntryType === "task" && (
        <AddTaskDialog
          initialOpen
          initialScheduledDate={calendarDraft.date}
          initialHour={calendarDraft.hour}
          initialDuration={calendarDraft.duration}
          initialStatus="in_progress"
          sidePanelAnchorId={calendarDraft.id}
          sidePanelAnchorVersion={`${calendarDraft.date}:${calendarDraft.hour}:${calendarDraft.duration}`}
          onDraftChange={updateTaskDraft}
          trigger={<span className="hidden" />}
          onOpenChange={(open) => {
            if (!open) {
              choosingNewEntryRef.current = false;
              setCalendarDraft(null);
              setNewEntrySlot(null);
              setNewEntryType(null);
            }
          }}
          onTaskAdded={refreshCalendar}
        />
      )}

      {calendarDraft?.type === "moment" && newEntryType === "moment" && (
        <AddMomentDialog
          initialOpen
          initialScheduledDate={calendarDraft.date}
          initialHour={calendarDraft.hour}
          initialDuration={calendarDraft.duration}
          sidePanelAnchorId={calendarDraft.id}
          sidePanelAnchorVersion={`${calendarDraft.date}:${calendarDraft.hour}:${calendarDraft.duration}`}
          onDraftChange={updateMomentDraft}
          trigger={<span className="hidden" />}
          onMomentChange={saveMoment}
          onOpenChange={(open) => {
            if (!open) {
              choosingNewEntryRef.current = false;
              setCalendarDraft(null);
              setNewEntrySlot(null);
              setNewEntryType(null);
            }
          }}
        />
      )}
      <AlertDialog
        open={overworkBlocked}
        onOpenChange={setOverworkBlocked}
      >
        <AlertDialogContent data-testid="overwork-alert">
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
