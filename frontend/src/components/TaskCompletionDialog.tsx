import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { type Task } from "@/data/tasks";
import { formatHours } from "@/data/notes";
import { createNote } from "@/lib/api";
import { useOnboarding } from "@/components/OnboardingProvider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function lessThan(planned: number) {
  return Math.max(0, planned - 0.5);
}

export function TaskCompletionDialog({
  task,
  onOpenChange,
}: {
  task: Task | null;
  onOpenChange: (open: boolean) => void;
}) {
  const planned = task?.duration ?? 1;
  const [actualTime, setActualTime] = useState(String(planned));
  const [noteText, setNoteText] = useState("");
  const queryClient = useQueryClient();
  const { activeStep } = useOnboarding();

  useEffect(() => {
    if (task) {
      setActualTime(String(task.duration));
      setNoteText("");
    }
  }, [task]);

  const mutation = useMutation({
    mutationFn: () =>
      createNote({
        client_id: task!.clientId,
        task_id: task!.seriesId || task!.id,
        task_occurrence_date: task!.occurrenceDate,
        actual_time_choice: Number(actualTime),
        note_text: noteText.trim(),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["notes"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["clients"],
      });
      onOpenChange(false);
    },
    onError: () =>
      toast.error("Couldn’t save the reflection. Please try again."),
  });
  const hasChanges = Number(actualTime) !== planned || Boolean(noteText.trim());

  return (
    <Dialog
      open={!!task}
      onOpenChange={onOpenChange}
    >
      <DialogContent className="rounded-3xl border-none bg-card sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display tracking-wide">
            How did it go?
          </DialogTitle>

          <DialogDescription>
            {task?.title} was planned for {formatHours(planned)}. A quick
            reflection helps make future estimates better.
          </DialogDescription>

          {activeStep === "completion" && (
            <p className="text-sm text-muted-foreground">
              These notes will surface later on this client’s detail page and in
              Notebook, so future work starts with the useful context.
            </p>
          )}
        </DialogHeader>

        <div className="space-y-4">
          <label className="block text-sm font-semibold">
            Was the time as planned?
            <select
              value={actualTime}
              onChange={(event) => setActualTime(event.target.value)}
              className="mt-2 w-full rounded-2xl border-none bg-secondary px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring/40"
            >
              <option value={lessThan(planned)}>
                Less than planned ({formatHours(lessThan(planned))})
              </option>

              <option value={planned}>
                About {formatHours(planned)} (as planned)
              </option>

              <option value={planned + 0.5}>
                More than planned ({formatHours(planned + 0.5)})
              </option>
            </select>
          </label>

          <label className="block text-sm font-semibold">
            Add a note (optional)
            <textarea
              value={noteText}
              onChange={(event) => setNoteText(event.target.value)}
              placeholder="Anything worth remembering?"
              className="mt-2 min-h-28 w-full resize-none rounded-2xl border-none bg-secondary px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-ring/40"
            />
          </label>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              disabled={mutation.isPending}
              className="rounded-full px-4 py-2.5 text-sm font-semibold text-muted-foreground hover:bg-secondary"
            >
              Skip
            </button>

            <button
              type="button"
              onClick={() => {
                if (hasChanges) mutation.mutate();
                else onOpenChange(false);
              }}
              disabled={mutation.isPending}
              className="rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground craft-shadow disabled:opacity-60"
            >
              {mutation.isPending ? "Saving…" : "Save note"}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
