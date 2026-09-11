import { useEffect, useState } from "react";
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
import { useJobs } from "@/context/jobs-context";
import { type Job } from "@/data/jobs";
import { cn } from "@/lib/utils";
import { fetchJobPriorities, type ApiStatus } from "@/lib/api";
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

export function AddJobDialog({
  job,
  trigger,
  onJobAdded,
  compact = false,
}: {
  job?: Job;
  trigger?: React.ReactNode;
  onJobAdded?: () => void | Promise<void>;
  compact?: boolean;
}) {
  const { clients } = useClients();
  const { addJob, addJobGroup, updateJob } = useJobs();
  const prioritiesQuery = useQuery(
    cachedQueryOptions("statuses", {
      queryKey: queryKeys.statuses("job-priorities"),
      queryFn: fetchJobPriorities,
    }),
  );
  const priorities = (prioritiesQuery.data || []) as ApiStatus[];
  const [open, setOpen] = useState(false);
  const [clientId, setClientId] = useState("");
  const [number, setNumber] = useState("1");
  const [quantity, setQuantity] = useState("1");
  const [distributeDueDates, setDistributeDueDates] = useState(false);
  const [title, setTitle] = useState("");
  const [info, setInfo] = useState("");
  const [status, setStatus] = useState<Job["status"]>("not_started");
  const [jobPriorityId, setJobPriorityId] = useState("");
  const [scheduledDate, setScheduledDate] = useState(getToday);
  const [dueDate, setDueDate] = useState(getToday);
  const [hour, setHour] = useState("");
  const [duration, setDuration] = useState("1");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (job) {
      setClientId(job.clientId);
      setNumber(String(job.number));
      setTitle(job.title);
      setInfo(job.info || "");
      setStatus(job.status);
      setJobPriorityId(job.jobPriorityId || priorities[0]?.id || "");
      setScheduledDate(job.scheduledDate);
      setDueDate(job.dueDate);
      setHour(job.hour == null ? "" : String(job.hour));
      setDuration(String(job.duration));
    } else {
      setClientId((current) => current || clients[0]?.id || "");
      setNumber((current) => current || "1");
      setJobPriorityId((current) => current || priorities[0]?.id || "");
      setScheduledDate(getToday());
      setDueDate(getToday());
    }
  }, [open, job, clients, priorities]);

  const reset = () => {
    setClientId("");
    setNumber("1");
    setQuantity("1");
    setTitle("");
    setInfo("");
    setStatus("not_started");
    setJobPriorityId("");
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
      jobPriorityId,
      scheduledDate,
      dueDate,
      hour: hour === "" ? null : Number(hour),
      duration: Math.max(1, Number(duration) || 1),
    };
    setIsSubmitting(true);
    try {
      if (job) await updateJob({ ...job, ...data });
      else if (itemCount > 1)
        await addJobGroup({ ...data, quantity: itemCount, distributeDueDates });
      else await addJob(data);
      await onJobAdded?.();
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
            data-testid="job-create-button"
            className={cn(
              "inline-flex items-center rounded-full bg-primary font-bold text-primary-foreground craft-shadow transition-all duration-500 ease-in-out hover:-translate-y-0.5",
              compact
                ? "h-8 gap-1.5 px-3 text-xs"
                : "gap-2 px-5 py-2.5 text-sm",
            )}
          >
            <Plus className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} /> New job
          </button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl border-none bg-card sm:max-w-2xl">
        {isSubmitting && (
          <DialogLoader label={job ? "Saving job changes" : "Adding job"} />
        )}

        <DialogHeader>
          <DialogTitle className="font-display tracking-wide">
            {job ? "Edit job" : "New job"}
          </DialogTitle>
          <DialogDescription>
            {job
              ? "Update this job on your craft table."
              : "Add a job to your working week."}
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={submit}
          data-testid="job-form"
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
            <Field label="Job number">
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
            {!job && (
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
            {!job && Number(quantity) > 1 && (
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
                value={jobPriorityId}
                onChange={(event) => setJobPriorityId(event.target.value)}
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
            <Field label="Scheduled date (Job start)">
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
            </Field>
          </div>
          <Field label="Info">
            <textarea
              className={cn(fieldClass, "min-h-24 resize-none")}
              value={info}
              onChange={(event) => setInfo(event.target.value)}
              placeholder="Notes about this job"
            />
          </Field>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground craft-shadow transition-transform hover:-translate-y-0.5"
          >
            {job ? "Save changes" : "Add job"}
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
