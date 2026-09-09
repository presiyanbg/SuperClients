import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  createStatus,
  deleteStatus,
  fetchStatuses,
  updateStatus,
  type StatusCollection,
  type ApiStatus,
} from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import { cachedQueryOptions, queryKeys } from "@/lib/query-cache";

const collections: Array<{ value: StatusCollection; label: string }> = [
  { value: "client-statuses", label: "Client statuses" },
  { value: "job-work-statuses", label: "Job work statuses" },
  { value: "expense-statuses", label: "Expense statuses" },
];

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export function StatusManager() {
  const [hydrated, setHydrated] = useState(false);
  const [collection, setCollection] =
    useState<StatusCollection>("client-statuses");
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftKey, setDraftKey] = useState("");
  const [draftLabel, setDraftLabel] = useState("");
  const [newKey, setNewKey] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const statusesQuery = useQuery(
    cachedQueryOptions("statuses", {
      queryKey: queryKeys.statuses(collection),
      queryFn: () => fetchStatuses(collection),
    }),
  );
  const statuses: ApiStatus[] = statusesQuery.data || [];
  const loading =
    !hydrated || (statusesQuery.isPending && statusesQuery.data === undefined);

  useEffect(() => {
    setHydrated(true);
  }, []);

  const refreshStatuses = async () => {
    await queryClient.invalidateQueries({
      queryKey: queryKeys.statuses(collection),
    });
  };

  const beginEdit = (status: ApiStatus) => {
    setEditingId(status.id);
    setDraftKey(status.key);
    setDraftLabel(status.label);
  };

  const saveEdit = async () => {
    if (!editingId || !draftKey.trim() || !draftLabel.trim()) return;
    try {
      setBusy(true);
      await updateStatus(collection, editingId, {
        key: draftKey.trim(),
        label: draftLabel.trim(),
      });
      setEditingId(null);
      await refreshStatuses();
    } catch (saveError: unknown) {
      setError(errorMessage(saveError, "Unable to update status."));
    } finally {
      setBusy(false);
    }
  };

  const addStatus = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!newKey.trim() || !newLabel.trim()) return;
    try {
      setBusy(true);
      await createStatus(collection, {
        key: newKey.trim(),
        label: newLabel.trim(),
      });
      setNewKey("");
      setNewLabel("");
      await refreshStatuses();
    } catch (createError: unknown) {
      setError(errorMessage(createError, "Unable to create status."));
    } finally {
      setBusy(false);
    }
  };

  const removeStatus = async (status: ApiStatus) => {
    try {
      setBusy(true);
      await deleteStatus(collection, status.id);
      await refreshStatuses();
    } catch (deleteError: unknown) {
      setError(errorMessage(deleteError, "Unable to delete status."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-3xl bg-card p-6 craft-shadow lg:col-span-2">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-base font-bold tracking-wide">
            Statuses
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Keep workflow labels tidy across the platform.
          </p>
        </div>
        <select
          value={collection}
          onChange={(event) =>
            setCollection(event.target.value as StatusCollection)
          }
          className="h-9 rounded-md border border-input bg-background px-3 text-sm"
        >
          {collections.map((option) => (
            <option
              key={option.value}
              value={option.value}
            >
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {error && <p className="mt-4 text-sm text-rose-500">{error}</p>}

      <form
        onSubmit={addStatus}
        className="mt-5 grid gap-2 sm:grid-cols-[1fr_1fr_auto]"
      >
        <Input
          value={newKey}
          onChange={(event) => setNewKey(event.target.value)}
          placeholder="status-key"
          aria-label="New status key"
        />
        <Input
          value={newLabel}
          onChange={(event) => setNewLabel(event.target.value)}
          placeholder="Status label"
          aria-label="New status label"
        />
        <Button
          type="submit"
          disabled={busy}
          className="gap-2"
        >
          <Plus className="h-4 w-4" /> Add
        </Button>
      </form>

      <div className="mt-4 divide-y divide-border rounded-2xl bg-secondary/50">
        {loading
          ? Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="flex items-center gap-3 px-4 py-3"
              >
                <Skeleton
                  variant="circle"
                  className="h-8 w-8"
                />
                <div className="flex-1 space-y-2">
                  <Skeleton
                    variant="line"
                    className="h-3 w-2/5"
                  />
                  <Skeleton
                    variant="line"
                    className="h-2.5 w-1/4"
                  />
                </div>
              </div>
            ))
          : statuses.map((status) => (
              <div
                key={status.id}
                className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center"
              >
                {editingId === status.id ? (
                  <>
                    <Input
                      value={draftKey}
                      onChange={(event) => setDraftKey(event.target.value)}
                      aria-label="Edit status key"
                    />
                    <Input
                      value={draftLabel}
                      onChange={(event) => setDraftLabel(event.target.value)}
                      aria-label="Edit status label"
                    />
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => void saveEdit()}
                        disabled={busy}
                        aria-label="Save status"
                      >
                        <Save className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => setEditingId(null)}
                        aria-label="Cancel edit"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </>
                ) : (
                  <>
                    <span className="min-w-0 flex-1 text-sm font-semibold">
                      {status.label}
                      <span className="ml-2 text-xs font-normal text-muted-foreground">
                        {status.key}
                      </span>
                    </span>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => beginEdit(status)}
                        aria-label={`Edit ${status.label}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => void removeStatus(status)}
                        disabled={busy}
                        aria-label={`Delete ${status.label}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </>
                )}
              </div>
            ))}
        {!loading && !busy && statuses.length === 0 && (
          <p className="px-4 py-5 text-sm text-muted-foreground">
            No statuses yet.
          </p>
        )}
      </div>
    </section>
  );
}
