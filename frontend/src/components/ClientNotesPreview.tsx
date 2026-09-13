import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { BookOpen } from "lucide-react";
import { NoteCard } from "@/components/NoteCard";
import { fetchNotes } from "@/lib/api";
import { cachedQueryOptions, queryKeys } from "@/lib/query-cache";
import { type ClientNote } from "@/data/notes";

export function ClientNotesPreview({ clientId }: { clientId: string }) {
  const notesQuery = useQuery(
    cachedQueryOptions("tasks", {
      queryKey: queryKeys.notes(clientId),
      queryFn: () => fetchNotes(clientId),
    }),
  );
  const notes = (notesQuery.data || []) as ClientNote[];

  return (
    <section className="mt-4 rounded-3xl bg-accent/50 p-5">
      <div className="flex items-center justify-between gap-3">
        <h4 className="flex items-center gap-2 font-display text-sm font-bold tracking-wide">
          <BookOpen className="h-4 w-4" /> Notebook
        </h4>

        <Link
          to="/clients/$clientId/notebook"
          params={{ clientId }}
          className="text-xs font-bold text-foreground underline-offset-4 hover:underline"
        >
          View all
        </Link>
      </div>

      {notesQuery.isPending ? (
        <p className="mt-3 text-xs text-muted-foreground">
          Loading reflections…
        </p>
      ) : notesQuery.isError ? (
        <p className="mt-3 text-xs text-muted-foreground">
          Reflections could not be loaded.
        </p>
      ) : notes.length === 0 ? (
        <p className="mt-3 text-xs text-muted-foreground">
          No task reflections yet.
        </p>
      ) : (
        <div className="mt-3 space-y-3">
          {notes.slice(0, 3).map((note) => (
            <NoteCard
              key={note.id}
              note={note}
            />
          ))}
        </div>
      )}
    </section>
  );
}
