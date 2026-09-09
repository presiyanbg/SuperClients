import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { paintForIndex } from "@/data/themes";
import { useTheme } from "@/context/theme-context";
import { useClients } from "@/context/clients-context";
import { useJobs } from "@/context/jobs-context";
import { hasUnbilledExpenses } from "@/data/expenses";
import { formatHour, workingHours, type Job } from "@/data/jobs";
import { GooglyEyes } from "./GooglyEyes";

const ROW = 60;
const GAP = 8;
const HALF_HOUR = (ROW + GAP) / 2;

function jobEnd(job: Job) {
  const last = workingHours[workingHours.length - 1]!;
  return Math.min(job.hour! + Math.max(0.5, job.duration), last + 1);
}

function hourAtPointer(clientY: number, columnTop: number) {
  const firstHour = workingHours[0]!;
  const lastHour = workingHours[workingHours.length - 1]!;
  const rawHour =
    firstHour + Math.round(((clientY - columnTop) / (ROW + GAP)) * 2) / 2;
  return Math.max(firstHour, Math.min(lastHour + 0.5, rawHour));
}

function overlapsJob(
  jobs: Job[],
  movingJobId: string,
  date: string,
  hour: number,
  duration: number,
) {
  const end = hour + Math.max(0.5, duration);
  return jobs.some((job) => {
    if (
      job.id === movingJobId ||
      job.scheduledDate !== date ||
      job.hour === null
    )
      return false;
    const otherEnd = job.hour + Math.max(0.5, job.duration);
    return job.hour < end && otherEnd > hour;
  });
}

export function JobsCalendar({
  jobs,
  weekDays,
  activeJobId,
  onSelect,
  onMove,
  onResize,
}: {
  jobs: Job[];
  weekDays: Array<{ date: string; label: string; short: string }>;
  activeJobId: string | null;
  onSelect: (job: Job) => void;
  onMove?: (jobId: string, date: string, hour: number) => void;
  onResize?: (
    jobId: string,
    date: string,
    hour: number,
    duration: number,
  ) => void;
}) {
  const { clients, paintIndex } = useClients();
  const { expenses } = useJobs();
  const { theme } = useTheme();
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const draggedRef = useRef(false);
  const resizeClickRef = useRef(false);
  const [over, setOver] = useState<{ date: string; hour: number } | null>(null);
  const resizeRef = useRef<{
    job: Job;
    date: string;
    edge: "top" | "bottom";
    gridTop: number;
    pointerId: number;
    startHour: number;
    endHour: number;
  } | null>(null);
  const [resizing, setResizing] = useState<string | null>(null);
  const [resizePreview, setResizePreview] = useState<{
    id: string;
    hour: number;
    duration: number;
  } | null>(null);
  const firstHour = workingHours[0]!;
  const columnHeight =
    workingHours.length * ROW + (workingHours.length - 1) * GAP;

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      const resize = resizeRef.current;
      if (!resize) return;
      const gridHour =
        firstHour +
        Math.max(
          0,
          Math.min(
            workingHours[workingHours.length - 1]! + 1 - firstHour,
            Math.round((event.clientY - resize.gridTop) / HALF_HOUR) * 0.5,
          ),
        );
      let hour = resize.startHour;
      let duration = resize.endHour - resize.startHour;
      if (resize.edge === "bottom") {
        duration = Math.max(0.5, gridHour - resize.startHour);
      } else {
        hour = Math.min(resize.endHour - 0.5, gridHour);
        duration = resize.endHour - hour;
      }
      resizeRef.current = { ...resize, job: { ...resize.job, hour, duration } };
      setResizePreview({ id: resize.job.id, hour, duration });
    };
    const handlePointerUp = () => {
      const resize = resizeRef.current;
      if (!resize) return;
      if (
        (resize.job.hour !== resize.startHour ||
          resize.job.duration !== resize.endHour - resize.startHour) &&
        !overlapsJob(
          jobs,
          resize.job.id,
          resize.date,
          resize.job.hour!,
          resize.job.duration,
        )
      ) {
        onResize?.(
          resize.job.id,
          resize.date,
          resize.job.hour!,
          resize.job.duration,
        );
      }
      resizeRef.current = null;
      setResizing(null);
      setResizePreview(null);
      setOver(null);
      window.setTimeout(() => {
        resizeClickRef.current = false;
      }, 0);
    };
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [firstHour, jobs, onResize]);

  return (
    <div className="h-full overflow-auto rounded-3xl bg-card p-3 craft-shadow sm:p-4">
      <div className="min-w-2xl">
        <div className="grid grid-cols-[3.5rem_repeat(5,minmax(0,1fr))] gap-2">
          <span />
          {weekDays.map((day) => (
            <span
              key={day.date}
              className="rounded-full bg-accent/50 py-1.5 text-center text-[11px] font-semibold"
            >
              {day.short}
            </span>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-[3.5rem_repeat(5,minmax(0,1fr))] gap-2">
          <div
            className="flex flex-col"
            style={{ gap: GAP }}
          >
            {workingHours.map((hour) => (
              <span
                key={hour}
                className="flex items-center justify-end text-[11px] font-semibold text-muted-foreground"
                style={{ height: ROW }}
              >
                {formatHour(hour)}
              </span>
            ))}
          </div>
          {weekDays.map((day) => {
            const dayJobs = jobs.filter(
              (job) => job.scheduledDate === day.date && job.hour !== null,
            );
            return (
              <div
                key={day.date}
                className="relative"
                style={{ height: columnHeight }}
                onDragOver={(event) => {
                  if (
                    !draggingId &&
                    !event.dataTransfer.types.includes("text/plain")
                  )
                    return;
                  event.preventDefault();
                  setOver({
                    date: day.date,
                    hour: hourAtPointer(
                      event.clientY,
                      event.currentTarget.getBoundingClientRect().top,
                    ),
                  });
                }}
                onDragLeave={(event) => {
                  if (event.currentTarget.contains(event.relatedTarget as Node))
                    return;
                  setOver((previous) =>
                    previous?.date === day.date ? null : previous,
                  );
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  const id =
                    draggingId ?? event.dataTransfer.getData("text/plain");
                  const job = jobs.find((item) => item.id === id);
                  const dropHour = hourAtPointer(
                    event.clientY,
                    event.currentTarget.getBoundingClientRect().top,
                  );
                  if (
                    job &&
                    (job.scheduledDate !== day.date || job.hour !== dropHour) &&
                    !overlapsJob(jobs, job.id, day.date, dropHour, job.duration)
                  ) {
                    onMove?.(job.id, day.date, dropHour);
                  }
                  setDraggingId(null);
                  setOver(null);
                }}
              >
                <div
                  className="flex flex-col"
                  style={{ gap: GAP }}
                >
                  {workingHours.map((hour) => (
                    <div
                      key={hour}
                      aria-hidden
                      className="flex flex-col overflow-hidden rounded-2xl bg-muted/45"
                      style={{ height: ROW }}
                    >
                      <span
                        className={cn(
                          "h-1/2 rounded-t-2xl border-b border-card/50 transition-colors hover:bg-accent/60",
                          over?.date === day.date &&
                          over.hour === hour &&
                          "bg-primary/25 ring-2 ring-inset ring-primary/40",
                        )}
                      />
                      <span
                        className={cn(
                          "h-1/2 rounded-b-2xl transition-colors hover:bg-accent/60",
                          over?.date === day.date &&
                          over.hour === hour + 0.5 &&
                          "bg-primary/25 ring-2 ring-inset ring-primary/40",
                        )}
                      />
                    </div>
                  ))}
                </div>
                {dayJobs.map((job) => {
                  const client = clients.find(
                    (item) => item.id === job.clientId,
                  );
                  const paint = paintForIndex(paintIndex(job.clientId), theme);
                  const active = activeJobId === job.id;
                  const displayHour =
                    resizePreview?.id === job.id
                      ? resizePreview.hour
                      : job.hour!;
                  const displayDuration =
                    resizePreview?.id === job.id
                      ? resizePreview.duration
                      : job.duration;
                  const span = Math.min(
                    jobEnd({
                      ...job,
                      hour: displayHour,
                      duration: displayDuration,
                    }) - displayHour,
                    workingHours[workingHours.length - 1]! + 1 - displayHour,
                  );
                  return (
                    <button
                      key={job.id}
                      type="button"
                      draggable
                      onDragStart={(event) => {
                        draggedRef.current = true;
                        setDraggingId(job.id);
                        event.dataTransfer.effectAllowed = "move";
                        event.dataTransfer.setData("text/plain", job.id);
                      }}
                      onDragEnd={() => {
                        setDraggingId(null);
                        setOver(null);
                      }}
                      onClick={() => {
                        if (draggedRef.current || resizeClickRef.current) {
                          draggedRef.current = false;
                          resizeClickRef.current = false;
                          return;
                        }
                        onSelect(job);
                      }}
                      aria-pressed={active}
                      className={cn(
                        "absolute inset-x-0 flex cursor-grab flex-col items-start overflow-hidden rounded-2xl px-2.5 py-1.5 text-left active:cursor-grabbing",
                        "craft-shadow transition-all duration-200 hover:-translate-y-0.5 hover:craft-shadow-lift",
                        "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40",
                        active &&
                        "-translate-y-0.5 craft-shadow-lift ring-4 ring-ring/50",
                        draggingId === job.id && "opacity-50",
                        resizing === job.id && "z-10",
                        paint.bg,
                        paint.text,
                      )}
                      style={{
                        top: (displayHour - firstHour) * (ROW + GAP),
                        height: span * ROW + Math.max(0, span - 1) * GAP,
                      }}
                    >
                      <span
                        aria-label="Resize job start"
                        onPointerDown={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          resizeClickRef.current = true;
                          const column =
                            event.currentTarget.closest(".relative");
                          const columnTop =
                            column?.getBoundingClientRect().top ?? 0;
                          const startHour = job.hour!;
                          resizeRef.current = {
                            job,
                            date: day.date,
                            edge: "top",
                            gridTop: columnTop,
                            pointerId: event.pointerId,
                            startHour,
                            endHour: startHour + Math.max(0.5, job.duration),
                          };
                          event.currentTarget.setPointerCapture(
                            event.pointerId,
                          );
                          setResizing(job.id);
                        }}
                        className="absolute inset-x-0 top-0 z-10 h-3 cursor-ns-resize"
                      />
                      <GooglyEyes
                        size="xs"
                        className="justify-start"
                      />
                      <span className="mt-0.5 flex w-full items-center gap-1 text-[11px] font-semibold">
                        <span className="truncate">
                          {client?.name ?? "Client"} #{job.number}
                        </span>
                        {hasUnbilledExpenses(expenses, job.id) && (
                          <span
                            aria-label="Unpaid rebilled expenses"
                            className="h-1.5 w-1.5 shrink-0 rounded-full bg-foreground/60"
                          />
                        )}
                      </span>
                      <span className="block w-full truncate text-[10px] font-medium opacity-75">
                        {job.title}
                      </span>
                      {span >= 1 && (
                        <span className="mt-auto block w-full truncate text-[10px] font-semibold opacity-75">
                          {formatHour(displayHour)} –{" "}
                          {formatHour(displayHour + span)}
                        </span>
                      )}
                      <span
                        aria-label="Resize job duration"
                        onPointerDown={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          resizeClickRef.current = true;
                          const column =
                            event.currentTarget.closest(".relative");
                          const columnTop =
                            column?.getBoundingClientRect().top ?? 0;
                          const startHour = job.hour!;
                          resizeRef.current = {
                            job,
                            date: day.date,
                            edge: "bottom",
                            gridTop: columnTop,
                            pointerId: event.pointerId,
                            startHour,
                            endHour: startHour + Math.max(0.5, job.duration),
                          };
                          event.currentTarget.setPointerCapture(
                            event.pointerId,
                          );
                          setResizing(job.id);
                        }}
                        className="absolute inset-x-0 bottom-0 z-10 h-3 cursor-ns-resize"
                      />
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
