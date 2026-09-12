import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { DialogLoader } from "@/components/DialogLoader";
import {
  createStatus,
  createTaskPriority,
  deleteStatus,
  deleteTaskPriority,
  fetchClientStatuses,
  fetchTaskPriorities,
  updateStatus,
  updateTaskPriority,
  type ApiStatus,
} from "@/lib/api";
import { cachedQueryOptions, queryKeys } from "@/lib/query-cache";
import { createTemporaryId } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type StatusManagerProps = {
  priority?: boolean;
};

export function StatusManager({ priority = false }: StatusManagerProps) {
  const queryClient = useQueryClient();
  const collection = priority ? "task-priorities" : "client-statuses";
  const label = priority ? "task priority" : "client status";
  const pluralLabel = priority ? "Task Priorities" : "Client Statuses";
  const fetchItems = priority ? fetchTaskPriorities : fetchClientStatuses;
  const createItem = priority ? createTaskPriority : createStatus;
  const updateItem = priority ? updateTaskPriority : updateStatus;
  const deleteItem = priority ? deleteTaskPriority : deleteStatus;
  const statusesQuery = useQuery(
    cachedQueryOptions("statuses", {
      queryKey: queryKeys.statuses(collection),
      queryFn: fetchItems,
    }),
  );
  const [mounted, setMounted] = useState(false);
  const statuses = mounted ? ((statusesQuery.data || []) as ApiStatus[]) : [];
  const [name, setName] = useState("");
  const [editingStatus, setEditingStatus] = useState<ApiStatus | null>(null);
  const [draft, setDraft] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  useEffect(() => setMounted(true), []);
  const statusKey = queryKeys.statuses(collection);
  const updateCache = (updater: (current: ApiStatus[]) => ApiStatus[]) => {
    queryClient.setQueryData<ApiStatus[]>(statusKey, (current = []) =>
      updater(current),
    );
  };
  const restore = (previous: ApiStatus[] | undefined) => {
    queryClient.setQueryData(statusKey, previous);
  };
  const add = () => {
    const statusName = name.trim();
    if (!statusName) return;
    const previous = queryClient.getQueryData<ApiStatus[]>(statusKey);
    const temporaryStatus: ApiStatus = {
      id: createTemporaryId(),
      name: statusName,
      sortOrder: Math.max(0, ...statuses.map((status) => status.sortOrder)) + 1,
    };
    updateCache((current) => [...current, temporaryStatus]);
    setName("");
    void createItem({ name: statusName }).then(
      (createdStatus) =>
        updateCache((current) =>
          current.map((status) =>
            status.id === temporaryStatus.id ? createdStatus : status,
          ),
        ),
      () => restore(previous),
    );
  };
  const move = (status: ApiStatus, direction: -1 | 1) => {
    const target = statuses[statuses.indexOf(status) + direction];
    if (!target) return;
    const previous = queryClient.getQueryData<ApiStatus[]>(statusKey);
    updateCache((current) =>
      current
        .map((item) => {
          if (item.id === status.id)
            return { ...item, sortOrder: target.sortOrder };
          if (item.id === target.id)
            return { ...item, sortOrder: status.sortOrder };
          return item;
        })
        .sort((a, b) => a.sortOrder - b.sortOrder),
    );
    void Promise.all([
      updateItem(status.id, { sortOrder: target.sortOrder }),
      updateItem(target.id, { sortOrder: status.sortOrder }),
    ]).catch(() => restore(previous));
  };
  const rename = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting || !editingStatus || !draft.trim()) return;
    const statusName = draft.trim();
    const previous = queryClient.getQueryData<ApiStatus[]>(statusKey);
    updateCache((current) =>
      current.map((status) =>
        status.id === editingStatus.id
          ? { ...status, name: statusName }
          : status,
      ),
    );
    setIsSubmitting(true);
    try {
      await updateItem(editingStatus.id, { name: statusName });
      setEditingStatus(null);
    } catch {
      restore(previous);
    } finally {
      setIsSubmitting(false);
    }
  };
  const remove = (status: ApiStatus) => {
    const previous = queryClient.getQueryData<ApiStatus[]>(statusKey);
    updateCache((current) => current.filter((item) => item.id !== status.id));
    void deleteItem(status.id).catch(() => restore(previous));
  };

  return (
    <section
      data-testid={`${collection}-manager`}
      className="rounded-3xl bg-card p-6 craft-shadow"
    >
      <h2 className="font-display text-base font-bold tracking-wide">
        {pluralLabel}
      </h2>

      <p className="mt-1 text-sm text-muted-foreground">
        Create and order the {priority ? "priorities used only by your tasks." : "statuses used only by your clients."}
      </p>

      <div className="mt-4 flex gap-2">
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && void add()}
          placeholder="New status"
          className="min-w-0 flex-1 rounded-xl bg-secondary px-3 py-2 text-sm outline-none"
        />

        <button
          type="button"
          onClick={() => void add()}
          className="rounded-xl bg-primary px-3 text-primary-foreground"
          aria-label={`Add ${label}`}
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      <ul className="mt-4 space-y-2">
        {statuses.map((status, index) => (
          <li
            key={status.id}
            className="flex items-center gap-2 rounded-xl bg-secondary/60 px-3 py-2"
          >
            <span className="min-w-0 flex-1 text-sm font-semibold">
              {status.name}
            </span>

            <button
              type="button"
              disabled={index === 0}
              onClick={() => move(status, -1)}
              aria-label={`Move ${status.name} up`}
            >
              <ArrowUp className="h-4 w-4" />
            </button>

            <button
              type="button"
              disabled={index === statuses.length - 1}
              onClick={() => move(status, 1)}
              aria-label={`Move ${status.name} down`}
            >
              <ArrowDown className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingStatus(status);
                setDraft(status.name);
              }}
              aria-label={`Rename ${status.name}`}
            >
              <Pencil className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => remove(status)}
              aria-label={`Delete ${status.name}`}
            >
              <Trash2 className="h-4 w-4 text-rose-700" />
            </button>
          </li>
        ))}
      </ul>

      <Dialog
        open={editingStatus !== null}
        onOpenChange={(open) => !open && setEditingStatus(null)}
      >
        <DialogContent className="rounded-3xl border-none bg-card sm:max-w-md">
          {isSubmitting && <DialogLoader label={`Saving ${label}`} />}

          <DialogHeader>
            <DialogTitle className="font-display tracking-wide">
              Edit {label}
            </DialogTitle>

            <DialogDescription>
              Update the {priority ? "priority text used by your tasks." : "status text used by your clients."}
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={rename}
            className="space-y-4"
          >
            <input
              autoFocus
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Status name"
              className="w-full rounded-2xl bg-secondary px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring/40"
              required
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingStatus(null)}
                className="rounded-2xl bg-secondary px-4 py-2.5 text-sm font-semibold"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-2xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground craft-shadow"
              >
                Save status
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
