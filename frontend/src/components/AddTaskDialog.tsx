import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { DialogLoader } from "@/components/DialogLoader";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useClients } from "@/context/clients-context";
import { useAuth } from "@/context/auth-context";
import { useTasks } from "@/context/tasks-context";
import { type Task } from "@/data/tasks";
import { type ClientNote, formatHours, normalizedTaskName } from "@/data/notes";
import { cn } from "@/lib/utils";
import { fetchNotes, fetchTaskPriorities, type ApiStatus } from "@/lib/api";
import { cachedQueryOptions, queryKeys } from "@/lib/query-cache";
import { TimePartsPicker } from "@/components/TimeWheelPicker";
import { useAnchoredPanel } from "@/hooks/use-anchored-panel";

const fieldClass =
  "w-full rounded-2xl border-none bg-secondary px-4 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/40";
const startHours = Array.from({ length: 10 }, (_, index) => 8 + index);
const statuses = [
  { value: "not_started", label: "Not started" },
  { value: "in_progress", label: "In Progress" },
  { value: "done", label: "Done" },
];
const minuteOptions = Array.from({ length: 12 }, (_, index) => index * 5);

type TaskRepeat = "" | "daily" | "weekdays" | "weekly" | "monthly" | "yearly";
type RepeatEnd = "never" | "date" | "count";
type RecurringEditScope = "occurrence" | "following" | "all";

function getToday() {
  const date = new Date();
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

function getTaskRepeat(task: Task): TaskRepeat {
  if (task.recurrenceFrequency !== "weekly") {
    return task.recurrenceFrequency || "";
  }

  const weekdays = task.recurrenceWeekdays || [];
  return weekdays.length === 5 && weekdays.every((day, index) => day === index + 1)
    ? "weekdays"
    : "weekly";
}

export function AddTaskDialog({
  task,
  trigger,
  onTaskAdded,
  compact = false,
  initialOpen = false,
  initialScheduledDate,
  initialHour,
  initialDuration,
  initialStatus,
  sidePanelAnchorId,
  sidePanelAnchorVersion,
  onDraftChange,
  onOpenChange,
}: {
  task?: Task;
  trigger?: React.ReactNode;
  onTaskAdded?: () => void | Promise<void>;
  compact?: boolean;
  initialOpen?: boolean;
  initialScheduledDate?: string;
  initialHour?: number;
  initialDuration?: number;
  initialStatus?: Task["status"];
  sidePanelAnchorId?: string;
  sidePanelAnchorVersion?: string;
  onDraftChange?: (draft: {
    title: string;
    clientId: string;
    scheduledDate: string;
    hour: number | null;
    duration: number;
  }) => void;
  onOpenChange?: (open: boolean) => void;
}) {
  const { user } = useAuth();
  const { clients } = useClients();
  const { addTask, addRecurringTask, updateTask } = useTasks();
  const prioritiesQuery = useQuery(
    cachedQueryOptions("statuses", {
      queryKey: queryKeys.statuses("task-priorities"),
      queryFn: fetchTaskPriorities,
    }),
  );
  const priorities = useMemo(
    () => (prioritiesQuery.data || []) as ApiStatus[],
    [prioritiesQuery.data],
  );
  const [open, setOpen] = useState(false);
  const [scheduleConflict, setScheduleConflict] = useState<string | null>(null);
  const [clientId, setClientId] = useState("");
  const [repeat, setRepeat] = useState<TaskRepeat>("");
  const [repeatEnd, setRepeatEnd] = useState<RepeatEnd>("never");
  const [repeatEndsOn, setRepeatEndsOn] = useState(getToday);
  const [repeatCount, setRepeatCount] = useState("10");
  const [editScope, setEditScope] = useState<RecurringEditScope>("occurrence");
  const [title, setTitle] = useState("");
  const [info, setInfo] = useState("");
  const [status, setStatus] = useState<Task["status"]>("not_started");
  const [taskPriorityId, setTaskPriorityId] = useState("");
  const [scheduledDate, setScheduledDate] = useState(getToday);
  const [dueDate, setDueDate] = useState(getToday);
  const [hour, setHour] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { panelRef, panelStyle } = useAnchoredPanel(
    sidePanelAnchorId,
    sidePanelAnchorVersion,
  );
  const notesQuery = useQuery(
    cachedQueryOptions("tasks", {
      queryKey: queryKeys.notes(clientId),
      queryFn: () => fetchNotes(clientId),
      enabled: Boolean(clientId),
    }),
  );
  const timeNotes = ((notesQuery.data || []) as ClientNote[]).filter(
    (note) => note.actualTimeChoice !== null,
  );
  const similarNotes = title.trim()
    ? timeNotes.filter(
        (note) =>
          note.taskName &&
          normalizedTaskName(note.taskName) === normalizedTaskName(title),
      )
    : [];
  const suggestionSamples = (similarNotes.length > 0 ? similarNotes : timeNotes)
    .slice(0, 3)
    .map((note) => note.actualTimeChoice as number);
  const suggestedDuration = suggestionSamples.length
    ? suggestionSamples.reduce((total, value) => total + value, 0) /
      suggestionSamples.length
    : null;
  const maximumDurationMinutes = Math.max(
    5,
    Math.round((user?.maxDailyWorkHours ?? 8) * 60),
  );
  const durationHours = Math.floor(durationMinutes / 60);
  const durationMinuteRemainder = durationMinutes % 60;
  const hourOptions = Array.from(
    { length: Math.floor(maximumDurationMinutes / 60) + 1 },
    (_, index) => index,
  );
  const availableMinuteOptions = minuteOptions.filter((minutes) => {
    const total = durationHours * 60 + minutes;
    return total >= 5 && total <= maximumDurationMinutes;
  });
  const selectedWeekday = new Date(
    `${scheduledDate}T00:00:00`,
  ).toLocaleDateString(undefined, { weekday: "long" });

  useEffect(() => {
    if (initialOpen) setOpen(true);
  }, [initialOpen]);

  useEffect(() => {
    if (!open) return;
    if (task) {
      setClientId(task.clientId);
      setTitle(task.title);
      setInfo(task.info || "");
      setStatus(task.status);
      setTaskPriorityId(task.taskPriorityId || priorities[0]?.id || "");
      setScheduledDate(task.scheduledDate);
      setDueDate(task.dueDate);
      setHour(task.hour == null ? "" : String(task.hour));
      setDurationMinutes(
        Math.min(
          maximumDurationMinutes,
          Math.max(5, Math.round(task.duration * 60)),
        ),
      );
      setRepeat(getTaskRepeat(task));
      setRepeatEnd(
        task.recurrenceEndsOn
          ? "date"
          : task.recurrenceCount
            ? "count"
            : "never",
      );
      setRepeatEndsOn(task.recurrenceEndsOn || task.scheduledDate);
      setRepeatCount(String(task.recurrenceCount || 10));
      setEditScope("occurrence");
    } else {
      setClientId((current) => current || clients[0]?.id || "");
      setTaskPriorityId((current) => current || priorities[0]?.id || "");
      setStatus(initialStatus || "not_started");
      setScheduledDate(initialScheduledDate || getToday());
      setDueDate(initialScheduledDate || getToday());
      setRepeatEndsOn(initialScheduledDate || getToday());
      setHour(initialHour === undefined ? "" : String(initialHour));
      setDurationMinutes((current) =>
        Math.min(
          maximumDurationMinutes,
          Math.max(
            5,
            initialDuration === undefined
              ? current
              : Math.round(initialDuration * 60),
          ),
        ),
      );
    }
  }, [
    open,
    task,
    clients,
    priorities,
    initialScheduledDate,
    initialHour,
    initialDuration,
    initialStatus,
    maximumDurationMinutes,
  ]);

  useEffect(() => {
    if (!open || task || !onDraftChange) return;
    onDraftChange({
      title: title.trim() || "New task",
      clientId,
      scheduledDate,
      hour: hour === "" ? null : Number(hour),
      duration: durationMinutes / 60,
    });
  }, [
    clientId,
    durationMinutes,
    hour,
    onDraftChange,
    open,
    scheduledDate,
    task,
    title,
  ]);

  const reset = () => {
    setClientId("");
    setRepeat("");
    setRepeatEnd("never");
    setRepeatEndsOn(getToday());
    setRepeatCount("10");
    setEditScope("occurrence");
    setTitle("");
    setInfo("");
    setStatus("not_started");
    setTaskPriorityId("");
    setScheduledDate(getToday());
    setDueDate(getToday());
    setHour("");
    setDurationMinutes(Math.min(60, maximumDurationMinutes));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting || !clientId || !title.trim()) return;
    const data = {
      clientId,
      title: title.trim(),
      info: info.trim(),
      status,
      taskPriorityId,
      scheduledDate,
      dueDate,
      hour: hour === "" ? null : Number(hour),
      duration: durationMinutes / 60,
    };
    const selectedDate = new Date(`${scheduledDate}T00:00:00`);
    const selectedIsoWeekday = ((selectedDate.getDay() + 6) % 7) + 1;
    const recurrenceData = {
      recurrenceFrequency: repeat
        ? repeat === "weekdays" || repeat === "weekly"
          ? "weekly" as const
          : repeat
        : null,
      recurrenceInterval: repeat ? task?.recurrenceInterval || 1 : null,
      recurrenceWeekdays:
        repeat === "weekdays"
          ? [1, 2, 3, 4, 5]
          : repeat === "weekly"
            ? [selectedIsoWeekday]
            : null,
      recurrenceEndsOn:
        repeat && repeatEnd === "date" ? repeatEndsOn : null,
      recurrenceCount:
        repeat && repeatEnd === "count"
          ? Math.max(1, Number(repeatCount) || 1)
          : null,
    };
    setIsSubmitting(true);
    try {
      if (task) {
        await updateTask({ ...task, ...data, ...recurrenceData }, editScope);
      }
      else if (repeat) {
        await addRecurringTask({
          ...data,
          ...recurrenceData,
          recurrenceFrequency: recurrenceData.recurrenceFrequency,
        });
      } else await addTask(data);
      await onTaskAdded?.();
      reset();
      setOpen(false);
      onOpenChange?.(false);
    } catch (error) {
      if (error instanceof Error && error.message.includes("overlaps")) {
        setScheduleConflict(error.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      modal={!sidePanelAnchorId}
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        onOpenChange?.(nextOpen);
      }}
    >
      <DialogTrigger asChild>
        {trigger || (
          <button
            type="button"
            data-onboarding="add-task"
            data-testid="task-create-button"
            className={cn(
              "inline-flex items-center rounded-full bg-primary font-bold text-primary-foreground craft-shadow transition-all duration-500 ease-in-out hover:-translate-y-0.5",
              compact
                ? "h-8 gap-1.5 px-3 text-xs"
                : "gap-2 px-5 py-2.5 text-sm",
            )}
          >
            <Plus className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} /> New task
          </button>
        )}
      </DialogTrigger>
      <DialogContent
        ref={panelRef}
        showOverlay={!sidePanelAnchorId}
        style={panelStyle}
        data-testid={sidePanelAnchorId ? "calendar-entry-editor" : undefined}
        onInteractOutside={(event) => {
          if (sidePanelAnchorId) event.preventDefault();
        }}
        className={cn(
          "max-h-[90vh] overflow-y-auto rounded-3xl border-none bg-card sm:max-w-2xl",
          sidePanelAnchorId &&
            "w-[calc(100vw-2rem)] sm:w-[26rem] sm:max-w-[26rem]",
        )}
      >
        {isSubmitting && (
          <DialogLoader label={task ? "Saving task changes" : "Adding task"} />
        )}

        <DialogHeader>
          <DialogTitle className="font-display tracking-wide">
            {task ? "Edit task" : "New task"}
          </DialogTitle>
          <DialogDescription>
            {task
              ? "Update this task on your craft table."
              : "Add a task to your working week."}
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={submit}
          data-testid="task-form"
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Client">
              <select
                className={fieldClass}
                value={clientId}
                onChange={(event) => setClientId(event.target.value)}
                required
              >
                <option value="">Select a client</option>
                {clients.map((client) => (
                  <option
                    key={client.id}
                    value={client.id}
                  >
                    {client.name}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Title">
              <input
                className={fieldClass}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Packaging mockups"
                required
              />
            </Field>

            <Field label="Priority">
              <select
                className={fieldClass}
                value={taskPriorityId}
                onChange={(event) => setTaskPriorityId(event.target.value)}
                required
              >
                <option value="">Select a priority</option>
                {priorities.map((priority) => (
                  <option
                    key={priority.id}
                    value={priority.id}
                  >
                    {priority.name}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Work status">
              <select
                className={fieldClass}
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                {statuses.map((option) => (
                  <option
                    key={option.value}
                    value={option.value}
                  >
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Scheduled date (Task start)">
              <input
                type="date"
                className={fieldClass}
                value={scheduledDate}
                onChange={(event) => {
                  setScheduledDate(event.target.value);
                  if (dueDate < event.target.value) {
                    setDueDate(event.target.value);
                  }
                  if (repeatEndsOn < event.target.value) {
                    setRepeatEndsOn(event.target.value);
                  }
                }}
                required
              />
            </Field>

            <Field label="Due date">
              <input
                type="date"
                min={repeat ? scheduledDate : undefined}
                className={fieldClass}
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
                required
              />
            </Field>

            <Field label="Start time">
              <TimePartsPicker
                className={fieldClass}
                value={hour}
                onChange={setHour}
                hours={startHours}
                allowUnassigned
              />
            </Field>

            <Field label="Task duration">
              <div className="grid grid-cols-2 gap-2">
                <span className="space-y-1">
                  <span className="block text-[11px] text-muted-foreground">
                    Hours
                  </span>

                  <select
                    aria-label="Task duration hours"
                    className={cn(fieldClass, "h-10")}
                    value={durationHours}
                    onChange={(event) => {
                      const next =
                        Number(event.target.value) * 60 +
                        durationMinuteRemainder;
                      setDurationMinutes(
                        Math.min(maximumDurationMinutes, Math.max(5, next)),
                      );
                    }}
                  >
                    {hourOptions.map((value) => (
                      <option
                        key={value}
                        value={value}
                      >
                        {value}
                      </option>
                    ))}
                  </select>
                </span>

                <span className="space-y-1">
                  <span className="block text-[11px] text-muted-foreground">
                    Minutes
                  </span>

                  <select
                    aria-label="Task duration minutes"
                    className={cn(fieldClass, "h-10")}
                    value={durationMinuteRemainder}
                    onChange={(event) =>
                      setDurationMinutes(
                        durationHours * 60 + Number(event.target.value),
                      )
                    }
                  >
                    {availableMinuteOptions.map((value) => (
                      <option
                        key={value}
                        value={value}
                      >
                        {value}
                      </option>
                    ))}
                  </select>
                </span>
              </div>

              {suggestedDuration !== null && (
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span>
                    {similarNotes.length > 0
                      ? `Past tasks like this took ~${formatHours(suggestedDuration)} for this client.`
                      : `Past tasks for this client took ~${formatHours(suggestedDuration)}.`}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setDurationMinutes(
                        Math.min(
                          maximumDurationMinutes,
                          Math.max(5, Math.round(suggestedDuration * 12) * 5),
                        ),
                      )
                    }
                    className="font-bold text-foreground underline underline-offset-4"
                  >
                    Use {formatHours(suggestedDuration)}
                  </button>
                </div>
              )}
            </Field>

            {task?.isRecurring && task.occurrenceDate && (
              <Field
                label="Apply changes to"
                className="sm:col-span-2"
              >
                <select
                  className={fieldClass}
                  value={editScope}
                  onChange={(event) =>
                    setEditScope(event.target.value as RecurringEditScope)
                  }
                >
                  <option value="occurrence">This occurrence</option>
                  <option value="following">This and following occurrences</option>
                  <option value="all">All occurrences</option>
                </select>
              </Field>
            )}

            <Field
              label="Repeat"
              className="sm:col-span-2"
            >
              <select
                className={fieldClass}
                value={repeat}
                disabled={Boolean(task?.occurrenceDate && editScope === "occurrence")}
                onChange={(event) =>
                  setRepeat(event.target.value as TaskRepeat)
                }
              >
                <option value="">Does not repeat</option>
                <option value="daily">Every day</option>
                <option value="weekdays">Every work day</option>
                <option value="weekly">Every {selectedWeekday}</option>
                <option value="monthly">
                  Every month on day {Number(scheduledDate.slice(-2))}
                </option>
                <option value="yearly">
                  Every year on this date
                </option>
              </select>
            </Field>

            {repeat && (
              <Field
                label="Repeat ends"
              >
                <select
                  className={fieldClass}
                  value={repeatEnd}
                  disabled={Boolean(task?.occurrenceDate && editScope === "occurrence")}
                  onChange={(event) =>
                    setRepeatEnd(event.target.value as RepeatEnd)
                  }
                >
                  <option value="never">Never</option>
                  <option value="date">On date</option>
                  <option value="count">After occurrences</option>
                </select>
              </Field>
            )}

            {repeat && repeatEnd === "date" && (
              <Field label="Repeat end date">
                <input
                  type="date"
                  min={scheduledDate}
                  className={fieldClass}
                  value={repeatEndsOn}
                  disabled={Boolean(task?.occurrenceDate && editScope === "occurrence")}
                  onChange={(event) => setRepeatEndsOn(event.target.value)}
                  required
                />
              </Field>
            )}

            {repeat && repeatEnd === "count" && (
              <Field label="Number of occurrences">
                <input
                  type="number"
                  min="1"
                  className={fieldClass}
                  value={repeatCount}
                  disabled={Boolean(task?.occurrenceDate && editScope === "occurrence")}
                  onChange={(event) => setRepeatCount(event.target.value)}
                  required
                />
              </Field>
            )}
          </div>

          <Field label="Info">
            <textarea
              className={cn(fieldClass, "min-h-24 resize-none")}
              value={info}
              onChange={(event) => setInfo(event.target.value)}
              placeholder="Notes about this task"
            />
          </Field>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground craft-shadow transition-transform hover:-translate-y-0.5"
          >
            {task ? "Save changes" : "Add task"}
          </button>
        </form>
      </DialogContent>

      <AlertDialog
        open={scheduleConflict !== null}
        onOpenChange={(nextOpen) => !nextOpen && setScheduleConflict(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              That time is already booked
            </AlertDialogTitle>

            <AlertDialogDescription>
              {scheduleConflict}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogAction>
              Choose another time
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}

function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block space-y-1.5", className)}>
      <span className="text-xs font-semibold text-muted-foreground">
        {label}
      </span>
      {children}
    </label>
  );
}
