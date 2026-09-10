import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { paintForIndex } from "@/data/themes";
import { useTheme } from "@/context/theme-context";
import { useClients } from "@/context/clients-context";
import { formatHour, workingHours, type Job } from "@/data/jobs";
import type { Moment } from "@/data/moments";
import { GooglyEyes } from "./GooglyEyes";

const OCCUPIED_ROW = 90;
const EMPTY_ROW = 44;
const GAP = 12;
const SNAP_STICKINESS = 0.75;

function jobEnd(job: Job) {
  return calendarEnd(job.hour!, job.duration);
}

function calendarEnd(hour: number, duration: number) {
  const last = workingHours[workingHours.length - 1]!;
  return Math.min(hour + Math.max(0.5, duration), last + 1);
}

function hourAtPointer(
  clientY: number,
  columnTop: number,
  rowHeights: number[],
) {
  const firstHour = workingHours[0]!;
  const lastHour = workingHours[workingHours.length - 1]!;
  const pointerOffset = clientY - columnTop;
  let rowTop = 0;

  for (let index = 0; index < rowHeights.length; index += 1) {
    const rowHeight = rowHeights[index]!;
    if (pointerOffset < rowTop + rowHeight + GAP / 2) {
      return Math.max(
        firstHour,
        Math.min(
          lastHour + 0.5,
          firstHour + index + (pointerOffset - rowTop < rowHeight / 2 ? 0 : 0.5),
        ),
      );
    }
    rowTop += rowHeight + GAP;
  }

  return lastHour + 0.5;
}

function hourOffset(hour: number, rowHeights: number[]) {
  const firstHour = workingHours[0]!;
  const boundedHour = Math.max(firstHour, Math.min(firstHour + rowHeights.length, hour));
  const wholeHours = Math.floor(boundedHour - firstHour);
  const fraction = boundedHour - firstHour - wholeHours;
  const rowsBefore = rowHeights
    .slice(0, wholeHours)
    .reduce((total, rowHeight) => total + rowHeight + GAP, 0);

  if (wholeHours === rowHeights.length) return rowsBefore - GAP;
  return rowsBefore + rowHeights[wholeHours]! * fraction;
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

function overlapsMoment(
  moments: Moment[],
  movingMomentId: string,
  date: string,
  hour: number,
  duration: number,
) {
  const end = hour + Math.max(0.5, duration);
  return moments.some((moment) => {
    if (
      moment.id === movingMomentId ||
      moment.scheduledDate !== date ||
      moment.hour === null
    )
      return false;
    const otherEnd = moment.hour + Math.max(0.5, moment.duration);
    return moment.hour < end && otherEnd > hour;
  });
}

export function JobsCalendar({
  jobs,
  moments,
  weekDays,
  activeJobId,
  activeMomentId,
  onSelect,
  onSelectMoment,
  onToggleDone,
  onMove,
  onMoveMoment,
  onResize,
  onResizeMoment,
}: {
  jobs: Job[];
  moments: Moment[];
  weekDays: Array<{ date: string; label: string; short: string }>;
  activeJobId: string | null;
  activeMomentId: string | null;
  onSelect: (job: Job) => void;
  onSelectMoment: (moment: Moment) => void;
  onToggleDone?: (job: Job) => void;
  onMove?: (
    jobId: string,
    date: string,
    hour: number,
    fromUnassigned?: boolean,
  ) => void;
  onMoveMoment?: (momentId: string, date: string, hour: number) => void;
  onResize?: (
    jobId: string,
    date: string,
    hour: number,
    duration: number,
  ) => void;
  onResizeMoment?: (
    momentId: string,
    date: string,
    hour: number,
    duration: number,
  ) => void;
}) {
  const { clients, paintIndex } = useClients();
  const { theme } = useTheme();
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const draggedRef = useRef(false);
  const resizeClickRef = useRef(false);
  const [over, setOver] = useState<{ date: string; hour: number } | null>(null);
  const [resizeSlot, setResizeSlot] = useState<{
    date: string;
    hour: number;
  } | null>(null);
  const resizeRef = useRef<{
    item: Pick<Job, "id" | "hour" | "duration">;
    kind: "job" | "moment";
    date: string;
    edge: "top" | "bottom";
    gridTop: number;
    pointerId: number;
    startHour: number;
    endHour: number;
    snappedHour: number;
  } | null>(null);
  const [resizing, setResizing] = useState<string | null>(null);
  const [resizePreview, setResizePreview] = useState<{
    id: string;
    hour: number;
    duration: number;
  } | null>(null);
  const firstHour = workingHours[0]!;
  const activeSlotHour = Math.floor((over ?? resizeSlot)?.hour ?? -1);
  const rowHeights = workingHours.map((hour) => {
    const hasScheduledItem = [...jobs, ...moments].some((item) => {
      if (item.hour === null) return false;
      return item.hour < hour + 1 && calendarEnd(item.hour, item.duration) > hour;
    });
    return hasScheduledItem || activeSlotHour === hour
      ? OCCUPIED_ROW
      : EMPTY_ROW;
  });
  const columnHeight = hourOffset(
    workingHours[workingHours.length - 1]! + 1,
    rowHeights,
  );

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      const resize = resizeRef.current;
      if (!resize) return;
      const pointerHour =
        firstHour +
        Math.max(
          0,
          Math.min(
            workingHours[workingHours.length - 1]! + 1 - firstHour,
            hourAtPointer(event.clientY, resize.gridTop, rowHeights) - firstHour,
          ),
        );
      const minHour =
        resize.edge === "bottom" ? resize.startHour + 0.5 : firstHour;
      const maxHour =
        resize.edge === "bottom"
          ? workingHours[workingHours.length - 1]! + 1
          : resize.endHour - 0.5;
      let snappedHour = resize.snappedHour;
      const threshold = SNAP_STICKINESS * 0.5;
      while (pointerHour - snappedHour >= threshold && snappedHour < maxHour) {
        snappedHour = Math.min(maxHour, snappedHour + 0.5);
      }
      while (snappedHour - pointerHour >= threshold && snappedHour > minHour) {
        snappedHour = Math.max(minHour, snappedHour - 0.5);
      }
      let hour = resize.startHour;
      let duration = resize.endHour - resize.startHour;
      if (resize.edge === "bottom") {
        duration = snappedHour - resize.startHour;
      } else {
        hour = snappedHour;
        duration = resize.endHour - hour;
      }
      resizeRef.current = {
        ...resize,
        snappedHour,
        item: { ...resize.item, hour, duration },
      };
      setResizePreview({ id: resize.item.id, hour, duration });
      setResizeSlot({ date: resize.date, hour: snappedHour });
    };
    const handlePointerUp = () => {
      const resize = resizeRef.current;
      if (!resize) return;
      if (
        resize.item.hour !== resize.startHour ||
        resize.item.duration !== resize.endHour - resize.startHour
      ) {
        const overlaps =
          resize.kind === "job"
            ? overlapsJob(
                jobs,
                resize.item.id,
                resize.date,
                resize.item.hour!,
                resize.item.duration,
              )
            : overlapsMoment(
                moments,
                resize.item.id,
                resize.date,
                resize.item.hour!,
                resize.item.duration,
              );
        if (!overlaps) {
          if (resize.kind === "job") {
            onResize?.(
              resize.item.id,
              resize.date,
              resize.item.hour!,
              resize.item.duration,
            );
          } else {
            onResizeMoment?.(
              resize.item.id,
              resize.date,
              resize.item.hour!,
              resize.item.duration,
            );
          }
        }
      }
      resizeRef.current = null;
      setResizing(null);
      setResizePreview(null);
      setResizeSlot(null);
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
  }, [firstHour, jobs, moments, onResize, onResizeMoment, rowHeights]);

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
                style={{ height: rowHeights[hour - firstHour] }}
              >
                {formatHour(hour)}
              </span>
            ))}
          </div>
          {weekDays.map((day) => {
            const dayJobs = jobs.filter(
              (job) => job.scheduledDate === day.date && job.hour !== null,
            );
            const dayMoments = moments.filter(
              (moment) =>
                moment.scheduledDate === day.date && moment.hour !== null,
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
                      rowHeights,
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
                  const dragData =
                    draggingId ?? event.dataTransfer.getData("text/plain");
                  const [dragKind, draggedId] = dragData.split(":");
                  const kind = draggedId ? dragKind : "job";
                  const id = draggedId || dragKind;
                  const job =
                    kind === "job" ? jobs.find((item) => item.id === id) : null;
                  const moment =
                    kind === "moment"
                      ? moments.find((item) => item.id === id)
                      : null;
                  const dropHour = hourAtPointer(
                    event.clientY,
                    event.currentTarget.getBoundingClientRect().top,
                    rowHeights,
                  );
                  if (
                    job &&
                    (job.scheduledDate !== day.date || job.hour !== dropHour) &&
                    !overlapsJob(jobs, job.id, day.date, dropHour, job.duration)
                  ) {
                    onMove?.(job.id, day.date, dropHour);
                  }
                  if (kind === "unassigned-job") {
                    onMove?.(id, day.date, dropHour, true);
                  }
                  if (
                    moment &&
                    (moment.scheduledDate !== day.date ||
                      moment.hour !== dropHour) &&
                    !overlapsMoment(
                      moments,
                      moment.id,
                      day.date,
                      dropHour,
                      moment.duration,
                    )
                  ) {
                    onMoveMoment?.(moment.id, day.date, dropHour);
                  }
                  setDraggingId(null);
                  setOver(null);
                }}
              >
                <div
                  className="flex flex-col"
                  style={{ gap: GAP }}
                >
                  {workingHours.map((hour) => {
                    return (
                      <div
                        key={hour}
                        aria-hidden
                        className="flex flex-col overflow-hidden rounded-2xl bg-muted/45"
                        style={{ height: rowHeights[hour - firstHour] }}
                      >
                        <span
                          className={cn(
                            "h-1/2 rounded-t-2xl border-b border-card/50",
                            over?.date === day.date &&
                              over.hour === hour &&
                              "bg-primary/25 ring-2 ring-inset ring-primary/40",
                          )}
                        />
                        <span
                          className={cn(
                            "h-1/2 rounded-b-2xl",
                            over?.date === day.date &&
                              over.hour === hour + 0.5 &&
                              "bg-primary/25 ring-2 ring-inset ring-primary/40",
                          )}
                        />
                      </div>
                    );
                  })}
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
                        if (
                          event.target instanceof Element &&
                          event.target.closest("[data-job-done-toggle]")
                        ) {
                          event.preventDefault();
                          return;
                        }
                        draggedRef.current = true;
                        setDraggingId(`job:${job.id}`);
                        event.dataTransfer.effectAllowed = "move";
                        event.dataTransfer.setData(
                          "text/plain",
                          `job:${job.id}`,
                        );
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
                        "animate-in fade-in zoom-in-95 duration-200 craft-shadow transition-all hover:-translate-y-0.5 hover:craft-shadow-lift motion-reduce:animate-none",
                        "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40",
                        active &&
                          "-translate-y-0.5 craft-shadow-lift ring-4 ring-ring/50",
                        draggingId === `job:${job.id}` && "opacity-50",
                        resizing === job.id && "z-10",
                        paint.bg,
                        paint.text,
                      )}
                      style={{
                        top: hourOffset(displayHour, rowHeights),
                        height:
                          hourOffset(displayHour + span, rowHeights) -
                          hourOffset(displayHour, rowHeights),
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
                            item: job,
                            kind: "job",
                            date: day.date,
                            edge: "top",
                            gridTop: columnTop,
                            pointerId: event.pointerId,
                            startHour,
                            endHour: startHour + Math.max(0.5, job.duration),
                            snappedHour: startHour,
                          };
                          event.currentTarget.setPointerCapture(
                            event.pointerId,
                          );
                          setResizing(job.id);
                        }}
                        className="absolute inset-x-0 top-0 z-10 h-3 cursor-ns-resize"
                      />
                      <div className="relative z-20 flex w-full items-center justify-between">
                        <GooglyEyes
                          size="xs"
                          className="justify-start"
                        />

                        <span
                          data-job-done-toggle
                          role="checkbox"
                          tabIndex={0}
                          aria-checked={job.status === "done"}
                          aria-label={`Mark ${job.title} as ${job.status === "done" ? "in progress" : "done"}`}
                          onPointerDown={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                          }}
                          onClick={(event) => {
                            event.stopPropagation();
                            onToggleDone?.(job);
                          }}
                          onKeyDown={(event) => {
                            if (event.key !== "Enter" && event.key !== " ") {
                              return;
                            }
                            event.preventDefault();
                            event.stopPropagation();
                            onToggleDone?.(job);
                          }}
                          className={cn(
                            "grid h-5 w-5 shrink-0 cursor-pointer place-items-center rounded-full border border-card/70 bg-card/55 text-transparent craft-shadow transition-colors",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70",
                            job.status === "done" &&
                              "bg-foreground text-background",
                          )}
                        >
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                      </div>
                      <span className="mt-0.5 flex w-full items-center gap-1 text-[11px] font-semibold">
                        <span className="truncate">
                          {client?.name ?? "Client"} #{job.number}
                        </span>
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
                            item: job,
                            kind: "job",
                            date: day.date,
                            edge: "bottom",
                            gridTop: columnTop,
                            pointerId: event.pointerId,
                            startHour,
                            endHour: startHour + Math.max(0.5, job.duration),
                            snappedHour:
                              startHour + Math.max(0.5, job.duration),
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
                {dayMoments.map((moment) => {
                  const displayHour =
                    resizePreview?.id === moment.id
                      ? resizePreview.hour
                      : moment.hour!;
                  const displayDuration =
                    resizePreview?.id === moment.id
                      ? resizePreview.duration
                      : moment.duration;
                  const span = Math.min(
                    calendarEnd(displayHour, displayDuration) - displayHour,
                    workingHours[workingHours.length - 1]! + 1 - displayHour,
                  );
                  return (
                    <button
                      key={moment.id}
                      type="button"
                      draggable
                      onDragStart={(event) => {
                        draggedRef.current = true;
                        setDraggingId(`moment:${moment.id}`);
                        event.dataTransfer.effectAllowed = "move";
                        event.dataTransfer.setData(
                          "text/plain",
                          `moment:${moment.id}`,
                        );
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
                        onSelectMoment(moment);
                      }}
                      aria-pressed={activeMomentId === moment.id}
                      className={cn(
                        "absolute inset-x-0 z-20 flex flex-col items-start overflow-hidden rounded-2xl border-2 border-primary/60 bg-primary/50 px-2.5 py-1.5 text-left text-foreground",
                        "animate-in fade-in zoom-in-95 duration-200 craft-shadow transition-all hover:-translate-y-0.5 hover:craft-shadow-lift motion-reduce:animate-none",
                        "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40",
                        activeMomentId === moment.id &&
                          "-translate-y-0.5 craft-shadow-lift ring-4 ring-ring/50",
                      )}
                      style={{
                        top: hourOffset(displayHour, rowHeights),
                        height:
                          hourOffset(displayHour + span, rowHeights) -
                          hourOffset(displayHour, rowHeights),
                      }}
                    >
                      <span
                        aria-label="Resize moment start"
                        onPointerDown={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          resizeClickRef.current = true;
                          const column =
                            event.currentTarget.closest(".relative");
                          const columnTop =
                            column?.getBoundingClientRect().top ?? 0;
                          const startHour = moment.hour!;
                          resizeRef.current = {
                            item: moment,
                            kind: "moment",
                            date: day.date,
                            edge: "top",
                            gridTop: columnTop,
                            pointerId: event.pointerId,
                            startHour,
                            endHour: startHour + Math.max(0.5, moment.duration),
                            snappedHour: startHour,
                          };
                          event.currentTarget.setPointerCapture(
                            event.pointerId,
                          );
                          setResizing(moment.id);
                        }}
                        className="absolute inset-x-0 top-0 z-10 h-3 cursor-ns-resize"
                      />
                      <GooglyEyes
                        size="xs"
                        className="justify-start"
                      />
                      <span className="block w-full truncate text-[11px] font-semibold opacity-90">
                        {moment.title}
                      </span>

                      {span >= 1 && (
                        <span className="mt-auto block w-full truncate text-[10px] font-semibold opacity-90">
                          {formatHour(displayHour)} –{" "}
                          {formatHour(displayHour + span)}
                        </span>
                      )}
                      <span
                        aria-label="Resize moment duration"
                        onPointerDown={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          resizeClickRef.current = true;
                          const column =
                            event.currentTarget.closest(".relative");
                          const columnTop =
                            column?.getBoundingClientRect().top ?? 0;
                          const startHour = moment.hour!;
                          resizeRef.current = {
                            item: moment,
                            kind: "moment",
                            date: day.date,
                            edge: "bottom",
                            gridTop: columnTop,
                            pointerId: event.pointerId,
                            startHour,
                            endHour: startHour + Math.max(0.5, moment.duration),
                            snappedHour:
                              startHour + Math.max(0.5, moment.duration),
                          };
                          event.currentTarget.setPointerCapture(
                            event.pointerId,
                          );
                          setResizing(moment.id);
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
