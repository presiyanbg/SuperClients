import { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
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
import {
  createMoment,
  deleteMoment,
  updateMoment,
  type MomentPayload,
} from "@/lib/api";
import { cn } from "@/lib/utils";
import type { Moment } from "@/data/moments";
import { TimePartsPicker } from "@/components/TimeWheelPicker";
import { useAnchoredPanel } from "@/hooks/use-anchored-panel";

type MomentChangeHandler = (
  payload: MomentPayload,
  moment?: Moment,
) => void | Promise<void>;

const fieldClass =
  "w-full rounded-2xl border-none bg-secondary px-4 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/40";
const startHours = Array.from({ length: 10 }, (_, index) => 8 + index);

function getToday() {
  const date = new Date();
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

export function AddMomentDialog({
  moment,
  trigger,
  onMomentSaved,
  onMomentDeleted,
  onMomentChange,
  onMomentRemove,
  compact = false,
  initialOpen = false,
  initialScheduledDate,
  initialHour,
  initialDuration,
  sidePanelAnchorId,
  sidePanelAnchorVersion,
  onDraftChange,
  onOpenChange,
}: {
  moment?: Moment;
  trigger?: React.ReactNode;
  onMomentSaved?: () => void | Promise<void>;
  onMomentDeleted?: () => void | Promise<void>;
  onMomentChange?: MomentChangeHandler;
  onMomentRemove?: (moment: Moment) => void | Promise<void>;
  compact?: boolean;
  initialOpen?: boolean;
  initialScheduledDate?: string;
  initialHour?: number;
  initialDuration?: number;
  sidePanelAnchorId?: string;
  sidePanelAnchorVersion?: string;
  onDraftChange?: (draft: {
    title: string;
    scheduledDate: string;
    hour: number | null;
    duration: number;
  }) => void;
  onOpenChange?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(Boolean(moment) || initialOpen);
  const [scheduleConflict, setScheduleConflict] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [info, setInfo] = useState("");
  const [scheduledDate, setScheduledDate] = useState(getToday);
  const [hour, setHour] = useState("");
  const [duration, setDuration] = useState("1");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { panelRef, panelStyle } = useAnchoredPanel(
    sidePanelAnchorId,
    sidePanelAnchorVersion,
  );

  useEffect(() => {
    if (initialOpen) setOpen(true);
  }, [initialOpen]);

  useEffect(() => {
    if (!open) return;
    setTitle(moment?.title || "");
    setInfo(moment?.info || "");
  }, [open, moment]);

  useEffect(() => {
    if (!open) return;
    setScheduledDate(moment?.scheduledDate || initialScheduledDate || getToday());
    setHour(
      moment?.hour == null
        ? initialHour === undefined
          ? ""
          : String(initialHour)
        : String(moment.hour),
    );
    setDuration(String(moment?.duration || initialDuration || 1));
  }, [
    open,
    moment,
    initialScheduledDate,
    initialHour,
    initialDuration,
  ]);

  useEffect(() => {
    if (!open || moment || !onDraftChange) return;
    onDraftChange({
      title: title.trim() || "New moment",
      scheduledDate,
      hour: hour === "" ? null : Number(hour),
      duration: Math.max(0.5, Number(duration) || 1),
    });
  }, [
    duration,
    hour,
    moment,
    onDraftChange,
    open,
    scheduledDate,
    title,
  ]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting || !title.trim() || hour === "") return;
    const data = {
      title: title.trim(),
      info: info.trim(),
      scheduled_date: scheduledDate,
      hour: Number(hour),
      duration: Math.max(0.5, Number(duration) || 1),
    };
    setIsSubmitting(true);
    try {
      if (onMomentChange) await onMomentChange(data, moment);
      else {
        if (moment) await updateMoment(moment.id, data);
        else await createMoment(data);
        await onMomentSaved?.();
      }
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

  const remove = async () => {
    if (!moment || isSubmitting) return;
    setIsSubmitting(true);
    try {
      if (onMomentRemove) await onMomentRemove(moment);
      else {
        await deleteMoment(moment.id);
        await onMomentDeleted?.();
      }
      setOpen(false);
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
            data-onboarding="add-moment"
            data-testid="moment-create-button"
            className={cn(
              "inline-flex items-center rounded-full bg-primary font-bold text-primary-foreground craft-shadow transition-all duration-500 ease-in-out hover:-translate-y-0.5",
              compact
                ? "h-8 gap-1.5 px-3 text-xs"
                : "gap-2 px-5 py-2.5 text-sm",
            )}
          >
            <Plus className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} /> New moment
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
          "max-h-[90vh] overflow-y-auto rounded-3xl border-none bg-card sm:max-w-xl",
          sidePanelAnchorId &&
            "w-[calc(100vw-2rem)] sm:w-[26rem] sm:max-w-[26rem]",
        )}
      >
        {isSubmitting && (
          <DialogLoader
            label={moment ? "Saving moment changes" : "Adding moment"}
          />
        )}

        <DialogHeader>
          <DialogTitle className="font-display tracking-wide">
            {moment ? "Edit moment" : "New moment"}
          </DialogTitle>

          <DialogDescription>
            {moment ? "Update this personal moment." : "Add time for yourself."}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={submit}
          data-testid="moment-form"
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Title"
              className="sm:col-span-2"
            >
              <input
                className={fieldClass}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Dance class"
                required
              />
            </Field>

            <Field label="Date">
              <input
                type="date"
                className={fieldClass}
                value={scheduledDate}
                onChange={(event) => setScheduledDate(event.target.value)}
                required
              />
            </Field>

            <Field label="Start time">
              <TimePartsPicker
                className={fieldClass}
                value={hour}
                onChange={setHour}
                hours={startHours}
              />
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

          <Field label="Notes">
            <textarea
              className={cn(fieldClass, "min-h-24 resize-none")}
              value={info}
              onChange={(event) => setInfo(event.target.value)}
              placeholder="Notes about this moment"
            />
          </Field>

          <div className="flex gap-3">
            {moment && (
              <button
                type="button"
                onClick={remove}
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 rounded-full bg-destructive px-5 py-3 text-sm font-bold text-destructive-foreground craft-shadow"
              >
                <Trash2 className="h-4 w-4" /> Delete
              </button>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground craft-shadow transition-transform hover:-translate-y-0.5"
            >
              {moment ? (
                <Pencil className="h-4 w-4" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              {moment ? "Save changes" : "Add moment"}
            </button>
          </div>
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
