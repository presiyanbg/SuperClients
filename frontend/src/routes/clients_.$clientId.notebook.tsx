import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { AddNoteDialog } from "@/components/AddNoteDialog";
import { NoteCard } from "@/components/NoteCard";
import { PageShell } from "@/components/PageShell";
import { useClients } from "@/context/clients-context";
import { type ClientNote } from "@/data/notes";
import { fetchNotes } from "@/lib/api";
import { cachedQueryOptions, queryKeys } from "@/lib/query-cache";

export const Route = createFileRoute("/clients_/$clientId/notebook")({
  component: NotebookPage,
});

function NotebookPage() {
  const { clientId } = Route.useParams();
  const { clients } = useClients();
  const client = clients.find((item) => item.id === clientId);
  const notesQuery = useQuery(
    cachedQueryOptions("tasks", {
      queryKey: queryKeys.notes(clientId),
      queryFn: () => fetchNotes(clientId),
    }),
  );
  const notes = (notesQuery.data || []) as ClientNote[];

  return (
    <PageShell
      title="Notebook"
      subtitle="Client Insights & Task Reflections"
      action={<AddNoteDialog clientId={clientId} />}
    >
      <Link
        to="/clients"
        className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        {client ? `Back to ${client.name}` : "Back to clients"}
      </Link>

      {notesQuery.isPending ? (
        <p className="mt-8 text-sm text-muted-foreground">Loading notebook…</p>
      ) : notesQuery.isError ? (
        <div className="mt-8 rounded-3xl bg-card p-6 text-sm text-muted-foreground craft-shadow">
          Couldn’t load this notebook. Please try again.
        </div>
      ) : notes.length === 0 ? (
        <div className="mt-8 rounded-3xl bg-card p-8 text-center craft-shadow">
          <h2 className="font-display text-lg font-bold tracking-wide">
            No notes yet
          </h2>

          <p className="mt-2 text-sm text-muted-foreground">
            Add your first note to remember what matters when working with this
            client.
          </p>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {notes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
            />
          ))}
        </div>
      )}
    </PageShell>
  );
}
