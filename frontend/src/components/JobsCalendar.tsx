import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { paintForIndex } from "@/data/themes";
import { useTheme } from "@/context/theme-context";
import { useClients } from "@/context/clients-context";
import { formatHour, type Job } from "@/data/jobs";
import type { Moment } from "@/data/moments";
import { GooglyEyes } from "./GooglyEyes";

const OCCUPIED_ROW = 90;
const EMPTY_ROW = 44;
const GAP = 12;
const SNAP_STICKINESS = 0.75;

function jobEnd(job: Job, lastHour: number) {
  return calendarEnd(job.hour!, job.duration, lastHour);
}

function calendarEnd(hour: number, duration: number, lastHour: number) {
  return Math.min(hour + Math.max(0.5, duration), lastHour + 1);
}

function hourAtPointer(
  clientY: number,
  columnTop: number,
  rowHeights: number[],
  firstHour: number,
  lastHour: number,
) {
  const pointerOffset = clientY - columnTop;
  let rowTop = 0;

  for (let index = 0; index < rowHeights.length; index += 1) {
    const rowHeight = rowHeights[index]!;
    if (pointerOffset < rowTop + rowHeight + GAP / 2) {
      return Math.max(
        firstHour,
        Math.min(
          lastHour + 0.5,
          firstHour +
            index +
            (pointerOffset - rowTop < rowHeight / 2 ? 0 : 0.5),
        ),
      );
    }
    rowTop += rowHeight + GAP;
  }

  return lastHour + 0.5;
}

function hourOffset(hour: number, rowHeights: number[], firstHour: number) {
  const boundedHour = Math.max(
    firstHour,
    Math.min(firstHour + rowHeights.length, hour),
  );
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
  moments: Moment[],
  movingJobId: string,
  date: string,
  hour: number,
  duration: number,
) {
  const end = hour + Math.max(0.5, duration);
  return [...jobs, ...moments].some((item) => {
    if (
      ("clientId" in item && item.id === movingJobId) ||
      item.scheduledDate !== date ||
      item.hour === null
    )
      return false;
    const otherEnd = item.hour + Math.max(0.5, item.duration);
    return item.hour < end && otherEnd > hour;
  });
}

function overlapsMoment(
  moments: Moment[],
  jobs: Job[],
  movingMomentId: string,
  date: string,
  hour: number,
  duration: number,
) {
  const end = hour + Math.max(0.5, duration);
  return [...moments, ...jobs].some((item) => {
    if (
      (!("clientId" in item) && item.id === movingMomentId) ||
      item.scheduledDate !== date ||
      item.hour === null
    )
      return false;
    const otherEnd = item.hour + Math.max(0.5, item.duration);
    return item.hour < end && otherEnd > hour;
  });
}

export function JobsCalendar({
  jobs,
  unassignedJobs = [],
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
  onScroll,
  startHour = 8,
  endHour = 17,
}: {
  jobs: Job[];
  unassignedJobs?: Job[];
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
  onScroll?: () => void;
  startHour?: number;
  endHour?: number;
}) {
  const { clients, paintIndex } = useClients();
  const { theme } = useTheme();
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragPreview, setDragPreview] = useState<{
    kind: "job" | "moment" | "unassigned-job";
    id: string;
    x: number;
    y: number;
  } | null>(null);
  const draggedRef = useRef(false);
  const pointerDragRef = useRef<{
    kind: "job" | "moment" | "unassigned-job";
    id: string;
    pointerId: number;
    started: boolean;
    startX: number;
    startY: number;
  } | null>(null);
  const resizeClickRef = useRef(false);
  const longPressTimerRef = useRef<number | null>(null);
  const [resizeHandlesId, setResizeHandlesId] = useState<string | null>(null);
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
  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };
  const showResizeHandles = (
    event: React.PointerEvent<HTMLButtonElement>,
    id: string,
  ) => {
    if (event.pointerType !== "touch" && event.pointerType !== "pen") {
      return;
    }
    clearLongPress();
    longPressTimerRef.current = window.setTimeout(() => {
      pointerDragRef.current = null;
      resizeClickRef.current = true;
      setResizeHandlesId(id);
      longPressTimerRef.current = null;
    }, 450);
  };
  const calendarHours = Array.from(
    { length: Math.max(1, Math.ceil(endHour) - Math.floor(startHour)) },
    (_, index) => Math.floor(startHour) + index,
  );
  const firstHour = calendarHours[0]!;
  const lastHour = calendarHours[calendarHours.length - 1]!;
  const activeSlotHour = Math.floor((over ?? resizeSlot)?.hour ?? -1);
  const rowHeights = calendarHours.map((hour) => {
    const hasScheduledItem = [...jobs, ...moments].some((item) => {
      if (item.hour === null) return false;
      return (
        item.hour < hour + 1 &&
        calendarEnd(item.hour, item.duration, lastHour) > hour
      );
    });
    return hasScheduledItem || activeSlotHour === hour
      ? OCCUPIED_ROW
      : EMPTY_ROW;
  });
  const columnHeight = hourOffset(lastHour + 1, rowHeights, firstHour);

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      const resize = resizeRef.current;
      if (!resize) return;
      const pointerHour =
        firstHour +
        Math.max(
          0,
          Math.min(
            lastHour + 1 - firstHour,
            hourAtPointer(event.clientY, resize.gridTop, rowHeights, firstHour, lastHour) -
              firstHour,
          ),
        );
      const minHour =
        resize.edge === "bottom" ? resize.startHour + 0.5 : firstHour;
      const maxHour =
        resize.edge === "bottom"
          ? lastHour + 1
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
                moments,
                resize.item.id,
                resize.date,
                resize.item.hour!,
                resize.item.duration,
              )
            : overlapsMoment(
                moments,
                jobs,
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
  }, [firstHour, jobs, lastHour, moments, onResize, onResizeMoment, rowHeights]);

  useEffect(() => {
    const columnAtPointer = (clientX: number, clientY: number) => {
      const target = document.elementFromPoint(clientX, clientY);
      return target?.closest<HTMLElement>("[data-calendar-column]") ?? null;
    };
    const move = (clientX: number, clientY: number) => {
      const drag = pointerDragRef.current;
      if (!drag) return;
      if (!drag.started) {
        if (Math.hypot(clientX - drag.startX, clientY - drag.startY) < 8)
          return;
        clearLongPress();
        drag.started = true;
        draggedRef.current = true;
        setDraggingId(`${drag.kind}:${drag.id}`);
        setDragPreview({
          kind: drag.kind,
          id: drag.id,
          x: clientX,
          y: clientY,
        });
      }
      setDragPreview((preview) =>
        preview ? { ...preview, x: clientX, y: clientY } : preview,
      );
      const column = columnAtPointer(clientX, clientY);
      if (!column) {
        setOver(null);
        return;
      }
      setOver({
        date: column.dataset.calendarColumn!,
        hour: hourAtPointer(
          clientY,
          column.getBoundingClientRect().top,
          rowHeights,
          firstHour,
          lastHour,
        ),
      });
    };
    const end = (clientX: number, clientY: number) => {
      const drag = pointerDragRef.current;
      pointerDragRef.current = null;
      if (!drag?.started) return;
      const column = columnAtPointer(clientX, clientY);
      if (column) {
        const date = column.dataset.calendarColumn!;
        const hour = hourAtPointer(
          clientY,
          column.getBoundingClientRect().top,
          rowHeights,
          firstHour,
          lastHour,
        );
        if (drag.kind === "unassigned-job") {
          const job = unassignedJobs.find((item) => item.id === drag.id);
          if (
            job &&
            !overlapsJob(jobs, moments, job.id, date, hour, job.duration)
          ) {
            onMove?.(drag.id, date, hour, true);
          }
        } else if (drag.kind === "job") {
          const job = jobs.find((item) => item.id === drag.id);
          if (
            job &&
            (job.scheduledDate !== date || job.hour !== hour) &&
            !overlapsJob(jobs, moments, job.id, date, hour, job.duration)
          ) {
            onMove?.(job.id, date, hour);
          }
        } else {
          const moment = moments.find((item) => item.id === drag.id);
          if (
            moment &&
            (moment.scheduledDate !== date || moment.hour !== hour) &&
            !overlapsMoment(moments, jobs, moment.id, date, hour, moment.duration)
          ) {
            onMoveMoment?.(moment.id, date, hour);
          }
        }
      }
      setDraggingId(null);
      setDragPreview(null);
      setOver(null);
    };
    const handlePointerMove = (event: PointerEvent) => {
      if (pointerDragRef.current?.pointerId === event.pointerId) {
        move(event.clientX, event.clientY);
      }
    };
    const handlePointerUp = (event: PointerEvent) => {
      clearLongPress();
      if (pointerDragRef.current?.pointerId === event.pointerId) {
        end(event.clientX, event.clientY);
      }
    };
    const handleExternalDrag = (event: Event) => {
      const { phase, pointerId, clientX, clientY, id } = (
        event as CustomEvent<{
          phase: "start" | "move" | "end";
          pointerId: number;
          clientX: number;
          clientY: number;
          id: string;
        }>
      ).detail;
      if (phase === "start") {
        pointerDragRef.current = {
          kind: "unassigned-job",
          id,
          pointerId,
          started: false,
          startX: clientX,
          startY: clientY,
        };
      } else if (phase === "move") {
        move(clientX, clientY);
      } else {
        end(clientX, clientY);
      }
    };
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    window.addEventListener("calendar-unassigned-drag", handleExternalDrag);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
      window.removeEventListener(
        "calendar-unassigned-drag",
        handleExternalDrag,
      );
      clearLongPress();
    };
  }, [
    firstHour,
    jobs,
    lastHour,
    moments,
    onMove,
    onMoveMoment,
    rowHeights,
    unassignedJobs,
  ]);

  const previewJob =
    dragPreview?.kind === "job"
      ? jobs.find((job) => job.id === dragPreview.id)
      : null;
  const previewMoment =
    dragPreview?.kind === "moment"
      ? moments.find((moment) => moment.id === dragPreview.id)
      : null;
  const previewPaint = previewJob
    ? paintForIndex(paintIndex(previewJob.clientId), theme)
    : null;

  return (
    <div
      className="calendar-scroll h-full overflow-scroll rounded-3xl bg-card p-3 craft-shadow sm:p-4"
      onScroll={onScroll}
      onPointerDown={(event) => {
        if (!resizeHandlesId) return;
        if (
          event.target instanceof Element &&
          event.target.closest("[data-resize-handle]")
        ) {
          return;
        }
        resizeClickRef.current = true;
        setResizeHandlesId(null);
      }}
    >
      <div className="min-w-2xl">
        <div
          className="grid gap-2"
          style={{
            gridTemplateColumns: `3.5rem repeat(${weekDays.length}, minmax(0, 1fr))`,
          }}
        >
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
        <div
          className="mt-2 grid gap-2"
          style={{
            gridTemplateColumns: `3.5rem repeat(${weekDays.length}, minmax(0, 1fr))`,
          }}
        >
          <div
            className="flex flex-col"
            style={{ gap: GAP }}
          >
            {calendarHours.map((hour) => (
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
                data-calendar-column={day.date}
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
                      firstHour,
                      lastHour,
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
                    firstHour,
                    lastHour,
                  );
                  if (
                    job &&
                    (job.scheduledDate !== day.date || job.hour !== dropHour) &&
                    !overlapsJob(
                      jobs,
                      moments,
                      job.id,
                      day.date,
                      dropHour,
                      job.duration,
                    )
                  ) {
                    onMove?.(job.id, day.date, dropHour);
                  }
                  if (kind === "unassigned-job") {
                    const unassignedJob = unassignedJobs.find(
                      (item) => item.id === id,
                    );
                    if (
                      unassignedJob &&
                      !overlapsJob(
                        jobs,
                        moments,
                        unassignedJob.id,
                        day.date,
                        dropHour,
                        unassignedJob.duration,
                      )
                    ) {
                      onMove?.(id, day.date, dropHour, true);
                    }
                  }
                  if (
                    moment &&
                    (moment.scheduledDate !== day.date ||
                      moment.hour !== dropHour) &&
                    !overlapsMoment(
                      moments,
                      jobs,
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
                  {calendarHours.map((hour) => {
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
                    }, lastHour) - displayHour,
                    lastHour + 1 - displayHour,
                  );
                  return (
                    <button
                      key={job.id}
                      type="button"
                      onPointerDown={(event) => {
                        if (
                          event.target instanceof Element &&
                          event.target.closest("[data-job-done-toggle]")
                        ) {
                          return;
                        }
                        if (resizeHandlesId) {
                          return;
                        }
                        pointerDragRef.current = {
                          kind: "job",
                          id: job.id,
                          pointerId: event.pointerId,
                          started: false,
                          startX: event.clientX,
                          startY: event.clientY,
                        };
                        showResizeHandles(event, `job:${job.id}`);
                        event.currentTarget.setPointerCapture(event.pointerId);
                      }}
                      onClick={() => {
                        if (draggedRef.current || resizeClickRef.current) {
                          draggedRef.current = false;
                          resizeClickRef.current = false;
                          return;
                        }
                        setResizeHandlesId(null);
                        onSelect(job);
                      }}
                      aria-pressed={active}
                      className={cn(
                        "group absolute inset-x-0 flex touch-none select-none cursor-grab flex-col items-start overflow-visible rounded-2xl px-2.5 py-1.5 text-left active:cursor-grabbing",
                        "animate-in fade-in zoom-in-95 duration-200 craft-shadow transition-all hover:-translate-y-0.5 hover:craft-shadow-lift motion-reduce:animate-none",
                        "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40",
                        active &&
                          "-translate-y-0.5 craft-shadow-lift ring-4 ring-ring/50",
                        resizeHandlesId === `job:${job.id}` &&
                          "-translate-y-0.5 craft-shadow-lift ring-4 ring-primary/60",
                        draggingId === `job:${job.id}` && "opacity-50",
                        resizing === job.id && "z-10",
                      )}
                      style={{
                        ...paint,
                        top: hourOffset(displayHour, rowHeights, firstHour),
                        height:
                          hourOffset(displayHour + span, rowHeights, firstHour) -
                          hourOffset(displayHour, rowHeights, firstHour),
                      }}
                    >
                      <span
                        aria-label="Resize job start"
                        data-resize-handle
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
                        className={cn(
                          "absolute inset-x-0 -top-11 z-30 flex h-11 cursor-ns-resize items-end justify-center transition-opacity",
                          resizeHandlesId === `job:${job.id}`
                            ? "opacity-100"
                            : "pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100",
                        )}
                      >
                        <span
                          className={cn(
                            "relative grid h-4 w-4 -rotate-12 place-items-center rounded-full border-2 border-card/90 craft-shadow",
                          )}
                          style={paint}
                        >
                          <span
                            aria-hidden
                            className="absolute left-0.5 top-0.5 h-1 w-1 rounded-full bg-card/90"
                          />

                          <span className="sr-only">Resize start</span>
                        </span>
                      </span>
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
                        data-resize-handle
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
                        className={cn(
                          "absolute inset-x-0 -bottom-11 z-30 flex h-11 cursor-ns-resize items-start justify-center transition-opacity",
                          resizeHandlesId === `job:${job.id}`
                            ? "opacity-100"
                            : "pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100",
                        )}
                      >
                        <span
                          className={cn(
                            "relative grid h-4 w-4 rotate-12 place-items-center rounded-full border-2 border-card/90 craft-shadow",
                          )}
                          style={paint}
                        >
                          <span
                            aria-hidden
                            className="absolute left-0.5 top-0.5 h-1 w-1 rounded-full bg-card/90"
                          />

                          <span className="sr-only">Resize duration</span>
                        </span>
                      </span>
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
                    calendarEnd(displayHour, displayDuration, lastHour) - displayHour,
                    lastHour + 1 - displayHour,
                  );
                  return (
                    <button
                      key={moment.id}
                      type="button"
                      onPointerDown={(event) => {
                        if (resizeHandlesId) {
                          return;
                        }
                        pointerDragRef.current = {
                          kind: "moment",
                          id: moment.id,
                          pointerId: event.pointerId,
                          started: false,
                          startX: event.clientX,
                          startY: event.clientY,
                        };
                        showResizeHandles(event, `moment:${moment.id}`);
                        event.currentTarget.setPointerCapture(event.pointerId);
                      }}
                      onClick={() => {
                        if (draggedRef.current || resizeClickRef.current) {
                          draggedRef.current = false;
                          resizeClickRef.current = false;
                          return;
                        }
                        setResizeHandlesId(null);
                        onSelectMoment(moment);
                      }}
                      aria-pressed={activeMomentId === moment.id}
                      className={cn(
                        "group absolute inset-x-0 z-20 flex touch-none select-none flex-col items-start overflow-visible rounded-2xl border border-primary bg-primary/50 px-2.5 py-1.5 text-left text-primary",
                        "animate-in fade-in zoom-in-95 duration-200 craft-shadow transition-all hover:-translate-y-0.5 hover:craft-shadow-lift motion-reduce:animate-none",
                        "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40",
                        activeMomentId === moment.id &&
                          "-translate-y-0.5 craft-shadow-lift ring-4 ring-ring/50",
                        resizeHandlesId === `moment:${moment.id}` &&
                          "-translate-y-0.5 craft-shadow-lift ring-4 ring-primary/60",
                      )}
                      style={{
                        top: hourOffset(displayHour, rowHeights, firstHour),
                        height:
                          hourOffset(displayHour + span, rowHeights, firstHour) -
                          hourOffset(displayHour, rowHeights, firstHour),
                      }}
                    >
                      <span
                        aria-label="Resize moment start"
                        data-resize-handle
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
                        className={cn(
                          "absolute inset-x-0 -top-11 z-30 flex h-11 cursor-ns-resize items-end justify-center transition-opacity",
                          resizeHandlesId === `moment:${moment.id}`
                            ? "opacity-100"
                            : "pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100",
                        )}
                      >
                        <span className="relative grid h-4 w-4 -rotate-12 place-items-center rounded-full border border-primary bg-primary/50 craft-shadow">
                          <span
                            aria-hidden
                            className="absolute left-0.5 top-0.5 h-1 w-1 rounded-full bg-primary"
                          />

                          <span className="sr-only">Resize start</span>
                        </span>
                      </span>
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
                        data-resize-handle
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
                        className={cn(
                          "absolute inset-x-0 -bottom-11 z-30 flex h-11 cursor-ns-resize items-start justify-center transition-opacity",
                          resizeHandlesId === `moment:${moment.id}`
                            ? "opacity-100"
                            : "pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100",
                        )}
                      >
                        <span className="relative grid h-4 w-4 rotate-12 place-items-center rounded-full border border-primary bg-primary/50 craft-shadow">
                          <span
                            aria-hidden
                            className="absolute left-0.5 top-0.5 h-1 w-1 rounded-full bg-primary"
                          />

                          <span className="sr-only">Resize duration</span>
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
      {dragPreview && (
        <div
          aria-hidden
          className={cn(
            "pointer-events-none fixed z-50 w-44 -rotate-2 rounded-2xl px-3 py-2.5 craft-shadow-lift",
            previewMoment && "border border-primary bg-primary/50 text-primary",
          )}
          style={{
            ...(previewPaint ??
              (previewMoment
                ? {}
                : {
                    backgroundColor: "var(--primary)",
                    color: "var(--primary-foreground)",
                  })),
            left: dragPreview.x + 14,
            top: dragPreview.y + 14,
          }}
        >
          <span className="block truncate text-xs font-bold">
            {previewJob?.title ?? previewMoment?.title ?? "Unassigned job"}
          </span>

          <span className="mt-0.5 block text-[10px] font-semibold opacity-75">
            Moving
          </span>
        </div>
      )}
    </div>
  );
}
