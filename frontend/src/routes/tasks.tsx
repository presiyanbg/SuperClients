import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Pencil, RotateCcw, Trash2 } from "lucide-react";
import { AddTaskDialog } from "@/components/AddTaskDialog";
import { TaskDetailSheet } from "@/components/TaskDetailSheet";
import { PageShell } from "@/components/PageShell";
import { StatusPill } from "@/components/StatusPill";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useClients } from "@/context/clients-context";
import { useTasks } from "@/context/tasks-context";
import { fetchTasksPage } from "@/lib/api";
import { type Task } from "@/data/tasks";
import { cachedQueryOptions, queryKeys } from "@/lib/query-cache";

export const Route = createFileRoute("/tasks")({
  head: () => ({
    meta: [
      { title: "Tasks — Stickly Client Manager" },
      { name: "description", content: "Browse every task sorted by due date." },
    ],
  }),
  component: TasksPage,
});

function formatDate(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function TasksPage() {
  const { removeTask } = useTasks();
  const { clients } = useClients();
  const queryClient = useQueryClient();
  const [hydrated, setHydrated] = useState(false);
  const [page, setPage] = useState(1);
  const [clientFilter, setClientFilter] = useState("all");
  const [dueMonthFilter, setDueMonthFilter] = useState("");
  const [scheduledMonthFilter, setScheduledMonthFilter] = useState("");
  const [selected, setSelected] = useState<Task | null>(null);
  const tasksPageKey = queryKeys.tasks.page({
    page,
    clientId: clientFilter === "all" ? undefined : clientFilter,
    dueMonth: dueMonthFilter || undefined,
    scheduledMonth: scheduledMonthFilter || undefined,
  });
  const tasksQuery = useQuery(
    cachedQueryOptions("tasks", {
      queryKey: tasksPageKey,
      queryFn: () =>
        fetchTasksPage(
          page,
          clientFilter === "all" ? undefined : clientFilter,
          dueMonthFilter || undefined,
          scheduledMonthFilter || undefined,
        ),
    }),
  );
  const tasks: Task[] = tasksQuery.data?.tasks || [];
  const total = tasksQuery.data?.total || 0;
  const pageCount = tasksQuery.data?.lastPage || 1;
  const loading =
    !hydrated || (tasksQuery.isPending && tasksQuery.data === undefined);

  useEffect(() => {
    setPage(1);
  }, [clientFilter, dueMonthFilter, scheduledMonthFilter]);

  useEffect(() => {
    setHydrated(true);
  }, []);

  return (
    <PageShell
      title="Tasks"
      subtitle="Every task, lined up by its due date."
      action={
        <AddTaskDialog
          onTaskAdded={async () => {
            await tasksQuery.refetch();
          }}
        />
      }
    >
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <label
          htmlFor="task-client-filter"
          className="text-sm font-semibold"
        >
          Filter by client
        </label>
        <select
          id="task-client-filter"
          data-testid="task-client-filter"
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
        <label
          htmlFor="task-scheduled-month-filter"
          className="text-sm font-semibold"
        >
          Scheduled month
        </label>
        <input
          id="task-scheduled-month-filter"
          type="month"
          value={scheduledMonthFilter}
          onChange={(event) => setScheduledMonthFilter(event.target.value)}
          className="h-9 rounded-full border-0 bg-card px-4 text-sm craft-shadow outline-none focus:ring-2 focus:ring-ring"
        />
        <label
          htmlFor="task-month-filter"
          className="text-sm font-semibold"
        >
          Due month
        </label>
        <input
          id="task-month-filter"
          type="month"
          value={dueMonthFilter}
          onChange={(event) => setDueMonthFilter(event.target.value)}
          className="h-9 rounded-full border-0 bg-card px-4 text-sm craft-shadow outline-none focus:ring-2 focus:ring-ring"
        />
        <button
          type="button"
          onClick={() => {
            setClientFilter("all");
            setDueMonthFilter("");
            setScheduledMonthFilter("");
          }}
          disabled={
            clientFilter === "all" && !dueMonthFilter && !scheduledMonthFilter
          }
          className="ml-auto inline-flex h-9 items-center gap-2 rounded-full px-3 text-sm font-semibold text-muted-foreground hover:bg-card hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
        >
          <RotateCcw className="h-4 w-4" />
          Reset
        </button>
      </div>
      <>
        <div className="overflow-hidden rounded-3xl bg-card craft-shadow">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-5">Task</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Scheduled date</TableHead>
                <TableHead>Due date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead className="pr-5 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="h-32 text-center text-sm text-muted-foreground"
                  >
                    Loading...
                  </TableCell>
                </TableRow>
              ) : tasks.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="h-32 text-center text-sm text-muted-foreground"
                  >
                    No tasks found.
                  </TableCell>
                </TableRow>
              ) : (
                tasks.map((task) => {
                  const client = clients.find(
                    (item) => item.id === task.clientId,
                  );
                  return (
                    <TableRow key={task.id}>
                      <TableCell className="max-w-56 pl-5">
                        <button
                          type="button"
                          onClick={() => setSelected(task)}
                          className="text-left font-semibold hover:underline"
                        >
                          <span className="block truncate">{task.title}</span>
                          <span className="text-xs font-normal text-muted-foreground">
                            #{task.number}
                          </span>
                        </button>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {client?.name ?? "Unknown client"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {formatDate(task.scheduledDate)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-medium">
                        {formatDate(task.dueDate)}
                      </TableCell>
                      <TableCell>
                        <StatusPill status={task.status} />
                      </TableCell>
                      <TableCell>
                        {task.taskPriority ? (
                          <span className="inline-flex items-center rounded-full bg-secondary px-3 py-1 text-[11px] font-semibold tracking-wide">
                            {task.taskPriority.name}
                          </span>
                        ) : (
                          <span className="text-sm text-muted-foreground">
                            —
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="pr-5">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            title="Check task"
                            aria-label={`Check ${task.title}`}
                            onClick={() => setSelected(task)}
                            className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <AddTaskDialog
                            task={task}
                            trigger={
                              <button
                                type="button"
                                title="Edit task"
                                aria-label={`Edit ${task.title}`}
                                className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                            }
                          />
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <button
                                type="button"
                                title="Delete task"
                                aria-label={`Delete ${task.title}`}
                                className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-rose/20 hover:text-rose-700"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </AlertDialogTrigger>
                            <AlertDialogContent className="rounded-3xl border-none bg-card">
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete task?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This will permanently remove “{task.title}”
                                  from your tasks.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel className="rounded-full">
                                  Cancel
                                </AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => {
                                    void removeTask(task.id);
                                    queryClient.setQueryData<
                                      Awaited<ReturnType<typeof fetchTasksPage>>
                                    >(tasksPageKey, (current) =>
                                      current
                                        ? {
                                            ...current,
                                            tasks: current.tasks.filter(
                                              (item: Task) => item.id !== task.id,
                                            ),
                                            total: Math.max(
                                              0,
                                              current.total - 1,
                                            ),
                                          }
                                        : current,
                                    );
                                    if (selected?.id === task.id)
                                      setSelected(null);
                                  }}
                                  className="rounded-full bg-rose/70 text-foreground hover:bg-rose"
                                >
                                  Delete task
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
        {!loading && tasks.length > 0 && (
          <div className="mt-5 flex items-center justify-between gap-4">
            <span className="text-xs text-muted-foreground">
              Showing {tasks.length} of {total} tasks
            </span>
            {pageCount > 1 && (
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
                    { length: pageCount },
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
                        setPage((current) => Math.min(pageCount, current + 1));
                      }}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            )}
          </div>
        )}
      </>
      <TaskDetailSheet
        task={selected}
        onOpenChange={(open) => !open && setSelected(null)}
      />
    </PageShell>
  );
}
