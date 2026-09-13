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
import { useClients } from "@/context/clients-context";
import { useTasks } from "@/context/tasks-context";
import { type Task } from "@/data/tasks";
import { type ClientNote, formatHours, normalizedTaskName } from "@/data/notes";
import { cn } from "@/lib/utils";
import { fetchNotes, fetchTaskPriorities, type ApiStatus } from "@/lib/api";
import { cachedQueryOptions, queryKeys } from "@/lib/query-cache";

const fieldClass =
  "w-full rounded-2xl border-none bg-secondary px-4 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/40";
const hours = Array.from({ length: 20 }, (_, index) => 8 + index * 0.5);
const statuses = [
  { value: "not_started", label: "Not started" },
  { value: "in_progress", label: "In Progress" },
  { value: "done", label: "Done" },
];

function getToday() {
  const date = new Date();
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

function formatTime(value: number) {
  const hour = Math.floor(value) % 12 || 12;
  const minutes = value % 1 === 0.5 ? "30" : "00";
  return `${hour}:${minutes} ${value >= 12 ? "PM" : "AM"}`;
}

export function AddTaskDialog({
  task,
  trigger,
  onTaskAdded,
  compact = false,
}: {
  task?: Task;
  trigger?: React.ReactNode;
  onTaskAdded?: () => void | Promise<void>;
  compact?: boolean;
}) {
  const { clients } = useClients();
  const { addTask, addTaskGroup, updateTask } = useTasks();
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
  const [clientId, setClientId] = useState("");
  const [number, setNumber] = useState("1");
  const [quantity, setQuantity] = useState("1");
  const [distributeDueDates, setDistributeDueDates] = useState(false);
  const [title, setTitle] = useState("");
  const [info, setInfo] = useState("");
  const [status, setStatus] = useState<Task["status"]>("not_started");
  const [taskPriorityId, setTaskPriorityId] = useState("");
  const [scheduledDate, setScheduledDate] = useState(getToday);
  const [dueDate, setDueDate] = useState(getToday);
  const [hour, setHour] = useState("");
  const [duration, setDuration] = useState("1");
  const [isSubmitting, setIsSubmitting] = useState(false);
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

  useEffect(() => {
    if (!open) return;
    if (task) {
      setClientId(task.clientId);
      setNumber(String(task.number));
      setTitle(task.title);
      setInfo(task.info || "");
      setStatus(task.status);
      setTaskPriorityId(task.taskPriorityId || priorities[0]?.id || "");
      setScheduledDate(task.scheduledDate);
      setDueDate(task.dueDate);
      setHour(task.hour == null ? "" : String(task.hour));
      setDuration(String(task.duration));
    } else {
      setClientId((current) => current || clients[0]?.id || "");
      setNumber((current) => current || "1");
      setTaskPriorityId((current) => current || priorities[0]?.id || "");
      setScheduledDate(getToday());
      setDueDate(getToday());
    }
  }, [open, task, clients, priorities]);

  const reset = () => {
    setClientId("");
    setNumber("1");
    setQuantity("1");
    setTitle("");
    setInfo("");
    setStatus("not_started");
    setTaskPriorityId("");
    setDistributeDueDates(false);
    setScheduledDate(getToday());
    setDueDate(getToday());
    setHour("");
    setDuration("1");
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting || !clientId || !title.trim()) return;
    const itemCount = Math.max(1, Math.min(100, Number(quantity) || 1));
    const data = {
      clientId,
      number: Number(number) || 1,
      title: title.trim(),
      info: info.trim(),
      status,
      taskPriorityId,
      scheduledDate,
      dueDate,
      hour: hour === "" ? null : Number(hour),
      duration: Math.max(1, Number(duration) || 1),
    };
    setIsSubmitting(true);
    try {
      if (task) await updateTask({ ...task, ...data });
      else if (itemCount > 1)
        await addTaskGroup({
          ...data,
          quantity: itemCount,
          distributeDueDates,
        });
      else await addTask(data);
      await onTaskAdded?.();
      reset();
      setOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
    >
      <DialogTrigger asChild>
        {trigger || (
          <button
            type="button"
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
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl border-none bg-card sm:max-w-2xl">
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
            <Field
              label="Client"
              className="sm:col-span-2"
            >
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
            <Field label="Task number">
              <input
                type="number"
                min="1"
                className={cn(
                  fieldClass,
                  "disabled:cursor-not-allowed disabled:opacity-60",
                )}
                value={number}
                onChange={(event) => setNumber(event.target.value)}
                disabled={Number(quantity) > 1}
                required
              />
            </Field>
            {!task && (
              <Field label="Quantity">
                <input
                  type="number"
                  min="1"
                  max="100"
                  className={fieldClass}
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  required
                />
              </Field>
            )}
            {!task && Number(quantity) > 1 && (
              <label className="flex items-center gap-2 pb-2 text-sm sm:col-span-2">
                <input
                  type="checkbox"
                  checked={distributeDueDates}
                  onChange={(event) =>
                    setDistributeDueDates(event.target.checked)
                  }
                />{" "}
                Space due dates across weekdays
              </label>
            )}
            <Field label="Title">
              <input
                className={fieldClass}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Packaging mockups"
                required
              />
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
            <Field label="Due date">
              <input
                type="date"
                className={fieldClass}
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
                required
              />
            </Field>
            <Field label="Scheduled date (Task start)">
              <input
                type="date"
                className={fieldClass}
                value={scheduledDate}
                onChange={(event) => setScheduledDate(event.target.value)}
                required
              />
            </Field>
            <Field label="Start time">
              <select
                className={fieldClass}
                value={hour}
                onChange={(event) => setHour(event.target.value)}
              >
                <option value="">Unassigned</option>
                {hours.map((value) => (
                  <option
                    key={value}
                    value={value}
                  >
                    {formatTime(value)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Duration (hours)">
              <input
                type="number"
                min="0.5"
                max="10"
                step="0.5"
                className={fieldClass}
                value={duration}
                onChange={(event) => setDuration(event.target.value)}
              />

              {suggestedDuration !== null && (
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span>
                    {similarNotes.length > 0
                      ? `Past tasks like this took ~${formatHours(suggestedDuration)} for this client.`
                      : `Past tasks for this client took ~${formatHours(suggestedDuration)}.`}
                  </span>

                  <button
                    type="button"
                    onClick={() => setDuration(String(suggestedDuration))}
                    className="font-bold text-foreground underline underline-offset-4"
                  >
                    Use {formatHours(suggestedDuration)}
                  </button>
                </div>
              )}
            </Field>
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
