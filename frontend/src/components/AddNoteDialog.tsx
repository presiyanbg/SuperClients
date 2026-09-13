import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { createNote } from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function AddNoteDialog({
  clientId,
  trigger,
}: {
  clientId: string;
  trigger?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [noteText, setNoteText] = useState("");
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: () =>
      createNote({
        client_id: clientId,
        note_text: noteText.trim(),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["notes"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["clients"],
      });
      setNoteText("");
      setOpen(false);
    },
    onError: () => toast.error("Couldn’t save the note. Please try again."),
  });

  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
    >
      <DialogTrigger asChild>
        {trigger || (
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground craft-shadow"
          >
            <Plus className="h-4 w-4" /> Add note
          </button>
        )}
      </DialogTrigger>

      <DialogContent className="rounded-3xl border-none bg-card sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display tracking-wide">
            Add note
          </DialogTitle>

          <DialogDescription>
            Capture an observation worth remembering about this client.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (noteText.trim()) mutation.mutate();
          }}
          className="space-y-4"
        >
          <label className="block text-sm font-semibold">
            Note
            <textarea
              value={noteText}
              onChange={(event) => setNoteText(event.target.value)}
              placeholder="Anything useful for the next time you work together"
              className="mt-2 min-h-32 w-full resize-none rounded-2xl border-none bg-secondary px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-ring/40"
              required
            />
          </label>

          <button
            type="submit"
            disabled={mutation.isPending || !noteText.trim()}
            className="w-full rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground craft-shadow disabled:opacity-60"
          >
            {mutation.isPending ? "Saving note…" : "Save note"}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
