import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Eye, Pencil, RotateCcw, Trash2 } from "lucide-react";
import { AddJobDialog } from "@/components/AddJobDialog";
import { JobDetailSheet } from "@/components/JobDetailSheet";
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
import { useJobs } from "@/context/jobs-context";
import { fetchJobsPage } from "@/lib/api";
import { type Job } from "@/data/jobs";

export const Route = createFileRoute("/jobs")({
    head: () => ({
        meta: [
            { title: "Jobs — Stickly Client Manager" },
            { name: "description", content: "Browse every job sorted by due date." },
        ],
    }),
    component: JobsPage,
});

function formatDate(date: string) {
    return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

function JobsPage() {
    const { removeJob } = useJobs();
    const { clients } = useClients();
    const [jobs, setJobs] = useState<Job[]>([]);
    const [loading, setLoading] = useState(true);
    const [total, setTotal] = useState(0);
    const [pageCount, setPageCount] = useState(1);
    const [page, setPage] = useState(1);
    const [clientFilter, setClientFilter] = useState("all");
    const [dueMonthFilter, setDueMonthFilter] = useState("");
    const [scheduledMonthFilter, setScheduledMonthFilter] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);
    const [selected, setSelected] = useState<Job | null>(null);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        void fetchJobsPage(
            page,
            clientFilter === "all" ? undefined : clientFilter,
            dueMonthFilter || undefined,
            scheduledMonthFilter || undefined,
        )
            .then((result) => {
                if (cancelled) return;
                setJobs(result.jobs);
                setTotal(result.total);
                setPageCount(result.lastPage);
            })
            .catch(() => {
                if (cancelled) return;
                setJobs([]);
                setTotal(0);
                setPageCount(1);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [page, clientFilter, dueMonthFilter, scheduledMonthFilter, refreshKey]);

    useEffect(() => {
        setPage(1);
    }, [clientFilter, dueMonthFilter, scheduledMonthFilter]);

    return (
        <PageShell
            title="Jobs"
            subtitle="Every job, lined up by its due date."
            action={<AddJobDialog onJobAdded={() => setRefreshKey((current) => current + 1)} />}
        >
            <div className="mb-5 flex flex-wrap items-center gap-3">
                <label
                    htmlFor="job-client-filter"
                    className="text-sm font-semibold"
                >
                    Filter by client
                </label>
                <select
                    id="job-client-filter"
                    value={clientFilter}
                    onChange={(event) => setClientFilter(event.target.value)}
                    className="h-9 min-w-48 rounded-full border-0 bg-card px-4 text-sm craft-shadow outline-none focus:ring-2 focus:ring-ring"
                >
                    <option value="all">All clients</option>
                    {clients.map((client) => (
                        <option key={client.id} value={client.id}>
                            {client.name}
                        </option>
                    ))}
                </select>
                <label
                    htmlFor="job-scheduled-month-filter"
                    className="text-sm font-semibold"
                >
                    Scheduled month
                </label>
                <input
                    id="job-scheduled-month-filter"
                    type="month"
                    value={scheduledMonthFilter}
                    onChange={(event) => setScheduledMonthFilter(event.target.value)}
                    className="h-9 rounded-full border-0 bg-card px-4 text-sm craft-shadow outline-none focus:ring-2 focus:ring-ring"
                />
                <label
                    htmlFor="job-month-filter"
                    className="text-sm font-semibold"
                >
                    Due month
                </label>
                <input
                    id="job-month-filter"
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
                        clientFilter === "all" &&
                        !dueMonthFilter &&
                        !scheduledMonthFilter
                    }
                    className="ml-auto inline-flex h-9 items-center gap-2 rounded-full px-3 text-sm font-semibold text-muted-foreground hover:bg-card hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
                >
                    <RotateCcw className="h-4 w-4" />
                    Reset
                </button>
            </div>
            {loading ? (
                <p className="py-16 text-center text-sm text-muted-foreground">
                    Loading jobs…
                </p>
            ) : jobs.length === 0 ? (
                <p className="py-16 text-center text-sm text-muted-foreground">
                    No jobs found.
                </p>
            ) : (
                <>
                    <div className="overflow-hidden rounded-3xl bg-card craft-shadow">
                        <Table>
                            <TableHeader>
                                <TableRow className="hover:bg-transparent">
                                    <TableHead className="pl-5">Job</TableHead>
                                    <TableHead>Client</TableHead>
                                    <TableHead>Scheduled date</TableHead>
                                    <TableHead>Due date</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="pr-5 text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {jobs.map((job) => {
                                    const client = clients.find(
                                        (item) => item.id === job.clientId,
                                    );
                                    return (
                                        <TableRow key={job.id}>
                                            <TableCell className="max-w-56 pl-5">
                                                <button
                                                    type="button"
                                                    onClick={() => setSelected(job)}
                                                    className="text-left font-semibold hover:underline"
                                                >
                                                    <span className="block truncate">{job.title}</span>
                                                    <span className="text-xs font-normal text-muted-foreground">
                                                        #{job.number}
                                                    </span>
                                                </button>
                                            </TableCell>
                                            <TableCell className="whitespace-nowrap text-muted-foreground">
                                                {client?.name ?? "Unknown client"}
                                            </TableCell>
                                            <TableCell className="whitespace-nowrap text-muted-foreground">
                                                {formatDate(job.scheduledDate)}
                                            </TableCell>
                                            <TableCell className="whitespace-nowrap font-medium">
                                                {formatDate(job.dueDate)}
                                            </TableCell>
                                            <TableCell>
                                                <StatusPill status={job.status} />
                                            </TableCell>
                                            <TableCell className="pr-5">
                                                <div className="flex justify-end gap-1">
                                                    <button
                                                        type="button"
                                                        title="Check job"
                                                        aria-label={`Check ${job.title}`}
                                                        onClick={() => setSelected(job)}
                                                        className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                    </button>
                                                    <AddJobDialog
                                                        job={job}
                                                        trigger={
                                                            <button
                                                                type="button"
                                                                title="Edit job"
                                                                aria-label={`Edit ${job.title}`}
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
                                                                title="Delete job"
                                                                aria-label={`Delete ${job.title}`}
                                                                className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-rose/20 hover:text-rose-700"
                                                            >
                                                                <Trash2 className="h-4 w-4" />
                                                            </button>
                                                        </AlertDialogTrigger>
                                                        <AlertDialogContent className="rounded-3xl border-none bg-card">
                                                            <AlertDialogHeader>
                                                                <AlertDialogTitle>Delete job?</AlertDialogTitle>
                                                                <AlertDialogDescription>
                                                                    This will permanently remove “{job.title}”
                                                                    from your jobs.
                                                                </AlertDialogDescription>
                                                            </AlertDialogHeader>
                                                            <AlertDialogFooter>
                                                                <AlertDialogCancel className="rounded-full">
                                                                    Cancel
                                                                </AlertDialogCancel>
                                                                <AlertDialogAction
                                                                    onClick={() => {
                                                                        void removeJob(job.id);
                                                                        setJobs((current) =>
                                                                            current.filter((item) => item.id !== job.id),
                                                                        );
                                                                        setTotal((current) => Math.max(0, current - 1));
                                                                        if (selected?.id === job.id) setSelected(null);
                                                                    }}
                                                                    className="rounded-full bg-rose/70 text-foreground hover:bg-rose"
                                                                >
                                                                    Delete job
                                                                </AlertDialogAction>
                                                            </AlertDialogFooter>
                                                        </AlertDialogContent>
                                                    </AlertDialog>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    </div>
                    <div className="mt-5 flex items-center justify-between gap-4">
                        <span className="text-xs text-muted-foreground">
                            Showing {jobs.length} of {total} jobs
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
                </>
            )}
            <JobDetailSheet
                job={selected}
                onOpenChange={(open) => !open && setSelected(null)}
            />
        </PageShell>
    );
}
