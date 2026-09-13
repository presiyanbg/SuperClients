import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { RotateCcw } from "lucide-react";
import { AddNoteDialog } from "@/components/AddNoteDialog";
import { NoteCard } from "@/components/NoteCard";
import { PageShell } from "@/components/PageShell";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { useClients } from "@/context/clients-context";
import { type ClientNote } from "@/data/notes";
import { fetchNotesPage } from "@/lib/api";
import { cachedQueryOptions, queryKeys } from "@/lib/query-cache";

export const Route = createFileRoute("/notebook")({
  head: () => ({
    meta: [
      { title: "Notebook — Stickly Client Manager" },
      {
        name: "description",
        content: "Browse task reflections and client insights.",
      },
    ],
  }),
  component: NotebookPage,
});

function NotebookPage() {
  const { clients } = useClients();
  const [clientFilter, setClientFilter] = useState("all");
  const [page, setPage] = useState(1);
  const notesQuery = useQuery(
    cachedQueryOptions("tasks", {
      queryKey: queryKeys.notesPage({
        page,
        clientId: clientFilter === "all" ? undefined : clientFilter,
      }),
      queryFn: () =>
        fetchNotesPage(page, clientFilter === "all" ? undefined : clientFilter),
    }),
  );
  const notes = (notesQuery.data?.notes || []) as ClientNote[];
  const total = notesQuery.data?.total || 0;
  const lastPage = notesQuery.data?.lastPage || 1;

  useEffect(() => {
    setPage(1);
  }, [clientFilter]);

  return (
    <PageShell
      title="Notebook"
      subtitle="Client Insights & Task Reflections"
      action={
        clientFilter === "all" ? undefined : (
          <AddNoteDialog clientId={clientFilter} />
        )
      }
    >
      <div className="flex flex-wrap items-center gap-3">
        <label
          htmlFor="notebook-client-filter"
          className="text-sm font-semibold"
        >
          Filter by client
        </label>

        <select
          id="notebook-client-filter"
          data-testid="notebook-client-filter"
          value={clientFilter}
          onChange={(event) => setClientFilter(event.target.value)}
          className="h-9 min-w-48 rounded-full border-0 bg-card px-4 text-sm craft-shadow outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="all">All clients</option>
          {clients.map((client) => (
            <option
              key={client.id}
              value={client.id}
            >
              {client.name}
            </option>
          ))}
        </select>

        {clientFilter !== "all" && (
          <button
            type="button"
            onClick={() => setClientFilter("all")}
            className="inline-flex h-9 items-center gap-2 rounded-full px-3 text-sm font-semibold text-muted-foreground hover:bg-card hover:text-foreground"
          >
            <RotateCcw className="h-4 w-4" />
            Clear filter
          </button>
        )}
      </div>

      {notesQuery.isPending ? (
        <p className="mt-8 text-sm text-muted-foreground">Loading notebook…</p>
      ) : notesQuery.isError ? (
        <div className="mt-8 rounded-3xl bg-card p-6 text-sm text-muted-foreground craft-shadow">
          Couldn’t load the notebook. Please try again.
        </div>
      ) : notes.length === 0 ? (
        <div className="mt-8 rounded-3xl bg-card p-8 text-center craft-shadow">
          <h2 className="font-display text-lg font-bold tracking-wide">
            No notes yet
          </h2>

          <p className="mt-2 text-sm text-muted-foreground">
            {clientFilter === "all"
              ? "Choose a client to add your first note."
              : "Add your first note to remember what matters when working with this client."}
          </p>
        </div>
      ) : (
        <>
          <div className="mt-8 space-y-4">
            {notes.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                showClient
              />
            ))}
          </div>

          <div className="mt-5 flex items-center justify-between gap-4">
            <span className="text-xs text-muted-foreground">
              Showing {notes.length} of {total} notes
            </span>

            {lastPage > 1 && (
              <Pagination className="mx-0 w-auto">
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      href="#"
                      onClick={(event) => {
                        event.preventDefault();
                        setPage((current) => Math.max(1, current - 1));
                      }}
                    />
                  </PaginationItem>

                  {Array.from(
                    { length: lastPage },
                    (_, index) => index + 1,
                  ).map((number) => (
                    <PaginationItem key={number}>
                      <PaginationLink
                        href="#"
                        isActive={page === number}
                        onClick={(event) => {
                          event.preventDefault();
                          setPage(number);
                        }}
                      >
                        {number}
                      </PaginationLink>
                    </PaginationItem>
                  ))}

                  <PaginationItem>
                    <PaginationNext
                      href="#"
                      onClick={(event) => {
                        event.preventDefault();
                        setPage((current) => Math.min(lastPage, current + 1));
                      }}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            )}
          </div>
        </>
      )}
    </PageShell>
  );
}
