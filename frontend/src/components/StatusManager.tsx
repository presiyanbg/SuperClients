import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { createStatus, deleteStatus, fetchClientStatuses, updateStatus, type ApiStatus } from "@/lib/api";
import { cachedQueryOptions, queryKeys } from "@/lib/query-cache";

export function StatusManager() {
  const queryClient = useQueryClient();
  const statusesQuery = useQuery(cachedQueryOptions("statuses", { queryKey: queryKeys.statuses("client-statuses"), queryFn: fetchClientStatuses }));
  const statuses = (statusesQuery.data || []) as ApiStatus[];
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.statuses("client-statuses") });
  const add = async () => { if (!name.trim()) return; await createStatus({ name: name.trim() }); setName(""); await refresh(); };
  const move = async (status: ApiStatus, direction: -1 | 1) => {
    const target = statuses[statuses.indexOf(status) + direction];
    if (!target) return;
    await Promise.all([updateStatus(status.id, { sortOrder: target.sortOrder }), updateStatus(target.id, { sortOrder: status.sortOrder })]);
    await refresh();
  };

  return (
    <section className="rounded-3xl bg-card p-6 craft-shadow">
      <h2 className="font-display text-base font-bold tracking-wide">
        Client Statuses
      </h2>

      <p className="mt-1 text-sm text-muted-foreground">
        Create and order the statuses used only by your clients.
      </p>

      <div className="mt-4 flex gap-2">
        <input value={name} onChange={(event) => setName(event.target.value)} onKeyDown={(event) => event.key === "Enter" && void add()} placeholder="New status" className="min-w-0 flex-1 rounded-xl bg-secondary px-3 py-2 text-sm outline-none" />

        <button type="button" onClick={() => void add()} className="rounded-xl bg-primary px-3 text-primary-foreground" aria-label="Add client status">
          <Plus className="h-4 w-4" />
        </button>
      </div>

      <ul className="mt-4 space-y-2">
        {statuses.map((status, index) => (
          <li key={status.id} className="flex items-center gap-2 rounded-xl bg-secondary/60 px-3 py-2">
            {editing === status.id ? (
              <input autoFocus value={draft} onChange={(event) => setDraft(event.target.value)} onBlur={() => { if (draft.trim()) void updateStatus(status.id, { name: draft.trim() }).then(refresh); setEditing(null); }} onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()} className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
            ) : (
              <span className="min-w-0 flex-1 text-sm font-semibold">{status.name}</span>
            )}

            <button type="button" disabled={index === 0} onClick={() => void move(status, -1)} aria-label={`Move ${status.name} up`}><ArrowUp className="h-4 w-4" /></button>
            <button type="button" disabled={index === statuses.length - 1} onClick={() => void move(status, 1)} aria-label={`Move ${status.name} down`}><ArrowDown className="h-4 w-4" /></button>
            <button type="button" onClick={() => { setEditing(status.id); setDraft(status.name); }} aria-label={`Rename ${status.name}`}><Pencil className="h-4 w-4" /></button>
            <button type="button" onClick={() => void deleteStatus(status.id).then(refresh)} aria-label={`Delete ${status.name}`}><Trash2 className="h-4 w-4 text-rose-700" /></button>
          </li>
        ))}
      </ul>
    </section>
  );
}
