import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Archive, ArchiveRestore, Search } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { StickCard } from "@/components/StickCard";
import { ClientDetailSheet } from "@/components/ClientDetailSheet";
import { AddClientDialog } from "@/components/AddClientDialog";
import { useClients } from "@/context/clients-context";
import { type Client, type ClientStatus } from "@/data/clients";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchClientStatuses } from "@/lib/api";
import { cachedQueryOptions, queryKeys } from "@/lib/query-cache";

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

function ClientsPage() {
  const { archived, clients, loading, setArchived } = useClients();
  const [selected, setSelected] = useState<Client | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<ClientStatus | "all">("all");
  const [mounted, setMounted] = useState(false);
  const statusesQuery = useQuery(cachedQueryOptions("statuses", { queryKey: queryKeys.statuses("client-statuses"), queryFn: fetchClientStatuses }));
  const statuses = mounted
    ? (statusesQuery.data || []) as Array<{ name: string }>
    : [];
  const filters = [
    { key: "all", label: "All" },
    ...statuses.map((status) => ({ key: status.name, label: status.name })),
  ];

  useEffect(() => setMounted(true), []);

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
            data-testid="client-search-input"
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
        <div
          data-testid="client-list-loading"
          className="mt-10 flex flex-wrap justify-center gap-6 sm:justify-start"
        >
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
