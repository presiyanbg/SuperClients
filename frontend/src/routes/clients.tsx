import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Archive, ArchiveRestore, Search } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { StickCard } from "@/components/StickCard";
import { ClientDetailSheet } from "@/components/ClientDetailSheet";
import { AddClientDialog } from "@/components/AddClientDialog";
import { useClients } from "@/context/clients-context";
import { statusLabels, type Client, type ClientStatus } from "@/data/clients";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/clients")({
  head: () => ({
    meta: [
      { title: "Clients — Stickly Client Manager" },
      {
        name: "description",
        content:
          "Browse every client as a hand-painted craft stick, search by name and filter by work or payment status.",
      },
      { property: "og:title", content: "Clients — Stickly Client Manager" },
      {
        property: "og:description",
        content:
          "Every client as a hand-painted craft stick, searchable and filterable.",
      },
    ],
  }),
  component: ClientsPage,
});

const filters: Array<{ key: ClientStatus | "all"; label: string }> = [
  { key: "all", label: "All" },
  { key: "pending-work", label: statusLabels["pending-work"] },
  { key: "pending-payment", label: statusLabels["pending-payment"] },
  { key: "completed", label: statusLabels.completed },
];

function ClientsPage() {
  const { archived, clients, loading, setArchived } = useClients();
  const [selected, setSelected] = useState<Client | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<ClientStatus | "all">("all");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clients.filter(
      (c) =>
        (filter === "all" || c.status === filter) &&
        (q === "" ||
          c.name.toLowerCase().includes(q) ||
          c.company.toLowerCase().includes(q) ||
          c.project.toLowerCase().includes(q)),
    );
  }, [clients, query, filter]);

  return (
    <PageShell
      title="Clients"
      subtitle="Every client, painted onto their own little stick."
      action={<AddClientDialog />}
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3 rounded-full bg-card px-5 py-3 craft-shadow">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search clients, companies or projects…"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void setArchived(!archived)}
            className="inline-flex items-center gap-2 rounded-full bg-card px-4 py-2 text-xs font-semibold text-muted-foreground hover:bg-accent"
          >
            {archived ? (
              <ArchiveRestore className="h-3.5 w-3.5" />
            ) : (
              <Archive className="h-3.5 w-3.5" />
            )}
            {archived ? "Active clients" : "Archived clients"}
          </button>
          {filters.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={cn(
                "rounded-full px-4 py-2 text-xs font-semibold transition-colors",
                filter === f.key
                  ? "bg-primary text-primary-foreground craft-shadow"
                  : "bg-card text-muted-foreground hover:bg-accent",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="mt-10 flex flex-wrap justify-center gap-6 sm:justify-start">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton
              key={index}
              variant="box"
              className="h-64 w-40"
            />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <p className="mt-16 text-center text-sm text-muted-foreground">
          No sticks match that search yet.
        </p>
      ) : (
        <div className="mt-10 flex flex-wrap justify-center gap-6 sm:justify-start">
          {visible.map((client) => (
            <StickCard
              key={client.id}
              client={client}
              onSelect={setSelected}
            />
          ))}
        </div>
      )}

      <ClientDetailSheet
        client={selected}
        onOpenChange={(o) => !o && setSelected(null)}
      />
    </PageShell>
  );
}
