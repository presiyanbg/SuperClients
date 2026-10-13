import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { paintForIndex } from "@/data/themes";
import { useTheme } from "@/context/theme-context";
import { useClients } from "@/context/clients-context";
import {
  formatHour,
  MINIMUM_TASK_DURATION_HOURS,
  type Task,
} from "@/data/tasks";
import type { Moment } from "@/data/moments";
import { GooglyEyes } from "./GooglyEyes";

const OCCUPIED_ROW = 90;
const EMPTY_ROW = 44;
const GAP = 12;

function taskEnd(task: Task, lastHour: number) {
  return calendarEnd(task.hour!, task.duration, lastHour);
}

function calendarEnd(hour: number, duration: number, lastHour: number) {
  return Math.min(
    hour + Math.max(MINIMUM_TASK_DURATION_HOURS, duration),
    lastHour + 1,
  );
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

function preciseHourAtPointer(
  clientY: number,
  columnTop: number,
  rowHeights: number[],
  firstHour: number,
) {
  const pointerOffset = clientY - columnTop;
  let rowTop = 0;

  for (let index = 0; index < rowHeights.length; index += 1) {
    const rowHeight = rowHeights[index]!;
    if (pointerOffset <= rowTop + rowHeight) {
      const fraction = Math.max(
        0,
        Math.min(1, (pointerOffset - rowTop) / rowHeight),
      );
      return firstHour + index + fraction;
    }
    if (pointerOffset < rowTop + rowHeight + GAP) {
      return firstHour + index + 1;
    }
    rowTop += rowHeight + GAP;
  }

  return firstHour + rowHeights.length;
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

function overlapsTask(
  tasks: Task[],
  moments: Moment[],
  movingTaskId: string,
  date: string,
  hour: number,
  duration: number,
) {
  const end = hour + Math.max(MINIMUM_TASK_DURATION_HOURS, duration);
  return [...tasks, ...moments].some((item) => {
    if (
      ("clientId" in item && item.id === movingTaskId) ||
      item.scheduledDate !== date ||
      item.hour === null
    )
      return false;
    const otherEnd =
      item.hour + Math.max(MINIMUM_TASK_DURATION_HOURS, item.duration);
    return item.hour < end && otherEnd > hour;
  });
}

function overlapsMoment(
  moments: Moment[],
  tasks: Task[],
  movingMomentId: string,
  date: string,
  hour: number,
  duration: number,
) {
  const end = hour + Math.max(MINIMUM_TASK_DURATION_HOURS, duration);
  return [...moments, ...tasks].some((item) => {
    if (
      (!("clientId" in item) && item.id === movingMomentId) ||
      item.scheduledDate !== date ||
      item.hour === null
    )
      return false;
    const otherEnd =
      item.hour + Math.max(MINIMUM_TASK_DURATION_HOURS, item.duration);
    return item.hour < end && otherEnd > hour;
  });
}

export function TasksCalendar({
  tasks,
  unassignedTasks = [],
  moments,
  weekDays,
  activeTaskId,
  activeMomentId,
  draftItemId,
  onSelect,
  onSelectMoment,
  onToggleDone,
  onMove,
  onMoveMoment,
  onResize,
  onResizeMoment,
  onEmptySlot,
  onScroll,
  startHour = 8,
  endHour = 17,
}: {
  tasks: Task[];
  unassignedTasks?: Task[];
  moments: Moment[];
  weekDays: Array<{ date: string; label: string; short: string }>;
  activeTaskId: string | null;
  activeMomentId: string | null;
  draftItemId?: string;
  onSelect: (task: Task) => void;
  onSelectMoment: (moment: Moment) => void;
  onToggleDone?: (task: Task) => void;
  onMove?: (
    taskId: string,
    date: string,
    hour: number,
    fromUnassigned?: boolean,
  ) => void;
  onMoveMoment?: (momentId: string, date: string, hour: number) => void;
  onResize?: (
    taskId: string,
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
  onEmptySlot?: (date: string, hour: number) => void;
  onScroll?: () => void;
  startHour?: number;
  endHour?: number;
}) {
  const { clients, paintIndex } = useClients();
  const { theme } = useTheme();
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragPreview, setDragPreview] = useState<{
    kind: "task" | "moment" | "unassigned-task";
    id: string;
    x: number;
    y: number;
  } | null>(null);
  const draggedRef = useRef(false);
  const pointerDragRef = useRef<{
    kind: "task" | "moment" | "unassigned-task";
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
    item: Pick<Task, "id" | "hour" | "duration">;
    kind: "task" | "moment";
    date: string;
    edge: "top" | "bottom";
    gridTop: number;
    pointerId: number;
    startHour: number;
    endHour: number;
    snappedHour: number;
    pointerOffset: number;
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
  const isTouchPointer = (pointerType: string) =>
    pointerType === "touch" || pointerType === "pen";
  const calendarHours = Array.from(
    { length: Math.max(1, Math.ceil(endHour) - Math.floor(startHour)) },
    (_, index) => Math.floor(startHour) + index,
  );
  const firstHour = calendarHours[0]!;
  const lastHour = calendarHours[calendarHours.length - 1]!;
  const activeSlotHour = Math.floor((over ?? resizeSlot)?.hour ?? -1);
  const rowHeights = calendarHours.map((hour) => {
    const hasScheduledItem = [...tasks, ...moments].some((item) => {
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
      const pointerHour = preciseHourAtPointer(
        event.clientY,
        resize.gridTop,
        rowHeights,
        firstHour,
      ) - resize.pointerOffset;
      const minimumDuration =
        resize.kind === "task" ? MINIMUM_TASK_DURATION_HOURS : 0.5;
      const minHour =
        resize.edge === "bottom"
          ? resize.startHour + minimumDuration
          : firstHour;
      const maxHour =
        resize.edge === "bottom"
          ? lastHour + 1
          : resize.endHour - minimumDuration;
      const snapStepsPerHour = resize.kind === "task" ? 12 : 2;
      const snappedHour = Math.max(
        minHour,
        Math.min(
          maxHour,
          Math.round(pointerHour * snapStepsPerHour) / snapStepsPerHour,
        ),
      );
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
          resize.kind === "task"
            ? overlapsTask(
                tasks,
                moments,
                resize.item.id,
                resize.date,
                resize.item.hour!,
                resize.item.duration,
              )
            : overlapsMoment(
                moments,
                tasks,
                resize.item.id,
                resize.date,
                resize.item.hour!,
                resize.item.duration,
              );
        if (!overlaps) {
          if (resize.kind === "task") {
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
  }, [
    firstHour,
    tasks,
    lastHour,
    moments,
    onResize,
    onResizeMoment,
    rowHeights,
  ]);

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
        if (drag.kind === "unassigned-task") {
          const task = unassignedTasks.find((item) => item.id === drag.id);
          if (
            task &&
            !overlapsTask(tasks, moments, task.id, date, hour, task.duration)
          ) {
            onMove?.(drag.id, date, hour, true);
          }
        } else if (drag.kind === "task") {
          const task = tasks.find((item) => item.id === drag.id);
          if (
            task &&
            (task.scheduledDate !== date || task.hour !== hour) &&
            !overlapsTask(tasks, moments, task.id, date, hour, task.duration)
          ) {
            onMove?.(task.id, date, hour);
          }
        } else {
          const moment = moments.find((item) => item.id === drag.id);
          if (
            moment &&
            (moment.scheduledDate !== date || moment.hour !== hour) &&
            !overlapsMoment(
              moments,
              tasks,
              moment.id,
              date,
              hour,
              moment.duration,
            )
          ) {
            onMoveMoment?.(moment.id, date, hour);
          }
        }
      }
      setDraggingId(null);
      setDragPreview(null);
      setOver(null);
      if (drag.kind !== "unassigned-task") {
        setResizeHandlesId(null);
      }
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
          kind: "unassigned-task",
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
    tasks,
    lastHour,
    moments,
    onMove,
    onMoveMoment,
    rowHeights,
    unassignedTasks,
  ]);

  const previewTask =
    dragPreview?.kind === "task"
      ? tasks.find((task) => task.id === dragPreview.id)
      : null;
  const previewMoment =
    dragPreview?.kind === "moment"
      ? moments.find((moment) => moment.id === dragPreview.id)
      : null;
  const previewPaint = previewTask
    ? paintForIndex(paintIndex(previewTask.clientId), theme)
    : null;

  return (
    <div
      className={cn(
        "calendar-scroll h-full rounded-3xl bg-card p-3 craft-shadow sm:p-4",
        weekDays.length === 1
          ? "overflow-x-hidden overflow-y-scroll"
          : "overflow-scroll",
      )}
      onScroll={onScroll}
      onPointerDown={(event) => {
        if (!resizeHandlesId) return;
        if (
          event.target instanceof Element &&
          event.target.closest("[data-resize-handle], [data-calendar-item]")
        ) {
          return;
        }
        resizeClickRef.current = true;
        setResizeHandlesId(null);
      }}
    >
      <div
        className={cn(weekDays.length === 1 ? "min-w-0 w-full" : "min-w-2xl")}
      >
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
            const dayTasks = tasks.filter(
              (task) => task.scheduledDate === day.date && task.hour !== null,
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
                  const kind = draggedId ? dragKind : "task";
                  const id = draggedId || dragKind;
                  const task =
                    kind === "task"
                      ? tasks.find((item) => item.id === id)
                      : null;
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
                    task &&
                    (task.scheduledDate !== day.date ||
                      task.hour !== dropHour) &&
                    !overlapsTask(
                      tasks,
                      moments,
                      task.id,
                      day.date,
                      dropHour,
                      task.duration,
                    )
                  ) {
                    onMove?.(task.id, day.date, dropHour);
                  }
                  if (kind === "unassigned-task") {
                    const unassignedTask = unassignedTasks.find(
                      (item) => item.id === id,
                    );
                    if (
                      unassignedTask &&
                      !overlapsTask(
                        tasks,
                        moments,
                        unassignedTask.id,
                        day.date,
                        dropHour,
                        unassignedTask.duration,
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
                      tasks,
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
                        className="flex flex-col overflow-hidden rounded-2xl bg-muted/45"
                        style={{ height: rowHeights[hour - firstHour] }}
                      >
                        {[hour, hour + 0.5].map((slotHour, index) => (
                          <button
                            key={slotHour}
                            type="button"
                            aria-label={`Add an item on ${day.label} at ${formatHour(slotHour)}`}
                            onClick={() => onEmptySlot?.(day.date, slotHour)}
                            className={cn(
                              "h-1/2 w-full bg-transparent text-left transition-colors hover:bg-primary/20 focus-visible:bg-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/50",
                              index === 0 && "rounded-t-2xl border-b border-card/50",
                              index === 1 && "rounded-b-2xl",
                              over?.date === day.date &&
                                over.hour === slotHour &&
                                "bg-primary/25 ring-2 ring-inset ring-primary/40",
                            )}
                          />
                        ))}
                      </div>
                    );
                  })}
                </div>
                {dayTasks.map((task) => {
                  const client = clients.find(
                    (item) => item.id === task.clientId,
                  );
                  const paint = paintForIndex(paintIndex(task.clientId), theme);
                  const active = activeTaskId === task.id;
                  const displayHour =
                    resizePreview?.id === task.id
                      ? resizePreview.hour
                      : task.hour!;
                  const displayDuration =
                    resizePreview?.id === task.id
                      ? resizePreview.duration
                      : task.duration;
                  const span = Math.min(
                    taskEnd(
                      {
                        ...task,
                        hour: displayHour,
                        duration: displayDuration,
                      },
                      lastHour,
                    ) - displayHour,
                    lastHour + 1 - displayHour,
                  );
                  return (
                    <div
                      key={task.id}
                      data-calendar-item
                      data-calendar-item-id={task.id}
                      role="button"
                      tabIndex={0}
                      onPointerDown={(event) => {
                        if (
                          event.target instanceof Element &&
                          event.target.closest("[data-task-done-toggle]")
                        ) {
                          return;
                        }
                        const itemResizeId = `task:${task.id}`;
                        if (
                          resizeHandlesId &&
                          resizeHandlesId !== itemResizeId
                        ) {
                          return;
                        }
                        if (
                          isTouchPointer(event.pointerType) &&
                          resizeHandlesId === itemResizeId
                        ) {
                          pointerDragRef.current = {
                            kind: "task",
                            id: task.id,
                            pointerId: event.pointerId,
                            started: false,
                            startX: event.clientX,
                            startY: event.clientY,
                          };
                          event.currentTarget.setPointerCapture(
                            event.pointerId,
                          );
                          return;
                        }
                        // On touch layouts, scheduled cards deliberately need a
                        // long press before they become movable or resizable.
                        if (isTouchPointer(event.pointerType)) {
                          showResizeHandles(event, `task:${task.id}`);
                          event.currentTarget.setPointerCapture(
                            event.pointerId,
                          );
                          return;
                        }
                        pointerDragRef.current = {
                          kind: "task",
                          id: task.id,
                          pointerId: event.pointerId,
                          started: false,
                          startX: event.clientX,
                          startY: event.clientY,
                        };
                        event.currentTarget.setPointerCapture(event.pointerId);
                      }}
                      onClick={(event) => {
                        if (
                          event.target instanceof Element &&
                          event.target.closest("[data-task-done-toggle]")
                        ) {
                          return;
                        }
                        if (draggedRef.current || resizeClickRef.current) {
                          draggedRef.current = false;
                          resizeClickRef.current = false;
                          return;
                        }
                        setResizeHandlesId(null);
                        onSelect(task);
                      }}
                      onKeyDown={(event) => {
                        if (event.key !== "Enter" && event.key !== " ") {
                          return;
                        }
                        if (
                          event.target instanceof Element &&
                          event.target.closest("[data-task-done-toggle]")
                        ) {
                          return;
                        }
                        event.preventDefault();
                        setResizeHandlesId(null);
                        onSelect(task);
                      }}
                      aria-pressed={active}
                      className={cn(
                        "group absolute inset-x-0 z-10 flex touch-none select-none cursor-grab flex-col items-start overflow-visible rounded-2xl px-2.5 py-1.5 text-left active:cursor-grabbing",
                        "animate-in fade-in zoom-in-95 duration-200 craft-shadow transition-all hover:z-30 hover:-translate-y-0.5 hover:craft-shadow-lift motion-reduce:animate-none",
                        "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40",
                        active &&
                          "-translate-y-0.5 craft-shadow-lift ring-4 ring-ring/50",
                        (resizeHandlesId === `task:${task.id}` ||
                          draftItemId === task.id) &&
                          "z-40 -translate-y-0.5 craft-shadow-lift ring-4 ring-primary/60",
                        draggingId === `task:${task.id}` && "opacity-50",
                        resizing === task.id && "z-40",
                      )}
                      style={{
                        ...paint,
                        top: hourOffset(displayHour, rowHeights, firstHour),
                        height:
                          hourOffset(
                            displayHour + span,
                            rowHeights,
                            firstHour,
                          ) - hourOffset(displayHour, rowHeights, firstHour),
                      }}
                    >
                      <span
                        aria-label="Resize task start"
                        data-resize-handle
                        onPointerDown={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          resizeClickRef.current = true;
                          const column =
                            event.currentTarget.closest(".relative");
                          const columnTop =
                            column?.getBoundingClientRect().top ?? 0;
                          const startHour = task.hour!;
                          resizeRef.current = {
                            item: task,
                            kind: "task",
                            date: day.date,
                            edge: "top",
                            gridTop: columnTop,
                            pointerId: event.pointerId,
                            startHour,
                            endHour:
                              startHour +
                              Math.max(
                                MINIMUM_TASK_DURATION_HOURS,
                                task.duration,
                              ),
                            snappedHour: startHour,
                            pointerOffset:
                              preciseHourAtPointer(
                                event.clientY,
                                columnTop,
                                rowHeights,
                                firstHour,
                              ) - startHour,
                          };
                          event.currentTarget.setPointerCapture(
                            event.pointerId,
                          );
                          setResizing(task.id);
                        }}
                        className={cn(
                          "absolute inset-x-0 -top-11 z-30 flex h-11 cursor-ns-resize items-end justify-center transition-opacity",
                          resizeHandlesId === `task:${task.id}` ||
                            draftItemId === task.id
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
                          data-task-done-toggle
                          role="checkbox"
                          tabIndex={0}
                          aria-checked={task.status === "done"}
                          aria-label={`Mark ${task.title} as ${task.status === "done" ? "in progress" : "done"}`}
                          onPointerDown={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                          }}
                          onClick={(event) => {
                            event.stopPropagation();
                            onToggleDone?.(task);
                          }}
                          onKeyDown={(event) => {
                            if (event.key !== "Enter" && event.key !== " ") {
                              return;
                            }
                            event.preventDefault();
                            event.stopPropagation();
                            onToggleDone?.(task);
                          }}
                          className={cn(
                            "grid h-5 w-5 shrink-0 cursor-pointer place-items-center rounded-full border border-card/70 bg-card/55 text-transparent craft-shadow transition-colors",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70",
                            task.status === "done" &&
                              "bg-foreground text-background",
                          )}
                        >
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                      </div>
                      <span className="mt-0.5 flex w-full items-center gap-1 text-[11px] font-semibold">
                        <span className="truncate">
                          {client?.name ?? "Client"} #{task.number}
                        </span>
                      </span>
                      <span className="block w-full truncate text-[10px] font-medium">
                        {task.title}
                      </span>
                      {span >= 1 && (
                        <span className="mt-auto block w-full truncate text-[10px] font-semibold">
                          {formatHour(displayHour)} –{" "}
                          {formatHour(displayHour + span)}
                        </span>
                      )}
                      <span
                        aria-label="Resize task duration"
                        data-resize-handle
                        onPointerDown={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          resizeClickRef.current = true;
                          const column =
                            event.currentTarget.closest(".relative");
                          const columnTop =
                            column?.getBoundingClientRect().top ?? 0;
                          const startHour = task.hour!;
                          resizeRef.current = {
                            item: task,
                            kind: "task",
                            date: day.date,
                            edge: "bottom",
                            gridTop: columnTop,
                            pointerId: event.pointerId,
                            startHour,
                            endHour:
                              startHour +
                              Math.max(
                                MINIMUM_TASK_DURATION_HOURS,
                                task.duration,
                              ),
                            snappedHour:
                              startHour +
                              Math.max(
                                MINIMUM_TASK_DURATION_HOURS,
                                task.duration,
                              ),
                            pointerOffset:
                              preciseHourAtPointer(
                                event.clientY,
                                columnTop,
                                rowHeights,
                                firstHour,
                              ) -
                              (startHour +
                                Math.max(
                                  MINIMUM_TASK_DURATION_HOURS,
                                  task.duration,
                                )),
                          };
                          event.currentTarget.setPointerCapture(
                            event.pointerId,
                          );
                          setResizing(task.id);
                        }}
                        className={cn(
                          "absolute inset-x-0 -bottom-11 z-30 flex h-11 cursor-ns-resize items-start justify-center transition-opacity",
                          resizeHandlesId === `task:${task.id}` ||
                            draftItemId === task.id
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
                    </div>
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
                    calendarEnd(displayHour, displayDuration, lastHour) -
                      displayHour,
                    lastHour + 1 - displayHour,
                  );
                  return (
                    <button
                      key={moment.id}
                      type="button"
                      data-calendar-item
                      data-calendar-item-id={moment.id}
                      onPointerDown={(event) => {
                        const itemResizeId = `moment:${moment.id}`;
                        if (
                          resizeHandlesId &&
                          resizeHandlesId !== itemResizeId
                        ) {
                          return;
                        }
                        if (
                          isTouchPointer(event.pointerType) &&
                          resizeHandlesId === itemResizeId
                        ) {
                          pointerDragRef.current = {
                            kind: "moment",
                            id: moment.id,
                            pointerId: event.pointerId,
                            started: false,
                            startX: event.clientX,
                            startY: event.clientY,
                          };
                          event.currentTarget.setPointerCapture(
                            event.pointerId,
                          );
                          return;
                        }
                        if (isTouchPointer(event.pointerType)) {
                          showResizeHandles(event, `moment:${moment.id}`);
                          event.currentTarget.setPointerCapture(
                            event.pointerId,
                          );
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
                      onPointerUp={(event) => {
                        // Pointer capture on iOS can suppress the synthetic click
                        // for a short touch. Preserve tap-to-edit until move mode
                        // is entered by the long press.
                        if (
                          !isTouchPointer(event.pointerType) ||
                          resizeHandlesId === `moment:${moment.id}`
                        ) {
                          return;
                        }
                        clearLongPress();
                        resizeClickRef.current = true;
                        onSelectMoment(moment);
                      }}
                      aria-pressed={activeMomentId === moment.id}
                      className={cn(
                        "group absolute inset-x-0 z-20 flex touch-none select-none flex-col items-start overflow-visible rounded-2xl border border-primary bg-primary/50 px-2.5 py-1.5 text-left text-white",
                        "animate-in fade-in zoom-in-95 duration-200 craft-shadow transition-all hover:z-30 hover:-translate-y-0.5 hover:craft-shadow-lift motion-reduce:animate-none",
                        "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40",
                        activeMomentId === moment.id &&
                          "-translate-y-0.5 craft-shadow-lift ring-4 ring-ring/50",
                        (resizeHandlesId === `moment:${moment.id}` ||
                          draftItemId === moment.id) &&
                          "z-40 -translate-y-0.5 craft-shadow-lift ring-4 ring-primary/60",
                      )}
                      style={{
                        top: hourOffset(displayHour, rowHeights, firstHour),
                        height:
                          hourOffset(
                            displayHour + span,
                            rowHeights,
                            firstHour,
                          ) - hourOffset(displayHour, rowHeights, firstHour),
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
                            pointerOffset:
                              preciseHourAtPointer(
                                event.clientY,
                                columnTop,
                                rowHeights,
                                firstHour,
                              ) - startHour,
                          };
                          event.currentTarget.setPointerCapture(
                            event.pointerId,
                          );
                          setResizing(moment.id);
                        }}
                        className={cn(
                          "absolute inset-x-0 -top-11 z-30 flex h-11 cursor-ns-resize items-end justify-center transition-opacity",
                          resizeHandlesId === `moment:${moment.id}` ||
                            draftItemId === moment.id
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
                      <span className="block w-full truncate text-[11px] font-semibold text-white">
                        {moment.title}
                      </span>

                      {span >= 1 && (
                        <span className="mt-auto block w-full truncate text-[10px] font-semibold text-white">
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
                            pointerOffset:
                              preciseHourAtPointer(
                                event.clientY,
                                columnTop,
                                rowHeights,
                                firstHour,
                              ) -
                              (startHour + Math.max(0.5, moment.duration)),
                          };
                          event.currentTarget.setPointerCapture(
                            event.pointerId,
                          );
                          setResizing(moment.id);
                        }}
                        className={cn(
                          "absolute inset-x-0 -bottom-11 z-30 flex h-11 cursor-ns-resize items-start justify-center transition-opacity",
                          resizeHandlesId === `moment:${moment.id}` ||
                            draftItemId === moment.id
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
            {previewTask?.title ?? previewMoment?.title ?? "Unassigned task"}
          </span>

          <span className="mt-0.5 block text-[10px] font-semibold opacity-75">
            Moving
          </span>
        </div>
      )}
    </div>
  );
}
