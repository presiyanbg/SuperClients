import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Eye, Pencil, Trash2 } from "lucide-react";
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
import { type Job } from "@/data/jobs";

const PAGE_SIZE = 10;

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
    const { jobs, loading, removeJob } = useJobs();
    const { clients } = useClients();
    const [page, setPage] = useState(1);
    const [selected, setSelected] = useState<Job | null>(null);

    const sortedJobs = useMemo(
        () =>
            [...jobs].sort(
                (a, b) =>
                    a.dueDate.localeCompare(b.dueDate) || a.title.localeCompare(b.title),
            ),
        [jobs],
    );
    const pageCount = Math.max(1, Math.ceil(sortedJobs.length / PAGE_SIZE));
    const visibleJobs = sortedJobs.slice(
        (page - 1) * PAGE_SIZE,
        page * PAGE_SIZE,
    );

    useEffect(() => {
        if (page > pageCount) setPage(pageCount);
    }, [page, pageCount]);

    return (
        <PageShell
            title="Jobs"
            subtitle="Every job, lined up by its due date."
            action={<AddJobDialog />}
        >
            {loading ? (
                <p className="py-16 text-center text-sm text-muted-foreground">
                    Loading jobs…
                </p>
            ) : sortedJobs.length === 0 ? (
                <p className="py-16 text-center text-sm text-muted-foreground">
                    No jobs yet.
                </p>
            ) : (
                <>
                    <div className="overflow-hidden rounded-3xl bg-card craft-shadow">
                        <Table>
                            <TableHeader>
                                <TableRow className="hover:bg-transparent">
                                    <TableHead className="pl-5">Job</TableHead>
                                    <TableHead>Client</TableHead>
                                    <TableHead>Due date</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="pr-5 text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {visibleJobs.map((job) => {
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
                                                                        if (selected?.id === job.id)
                                                                            setSelected(null);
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
                            Showing {visibleJobs.length} of {sortedJobs.length} jobs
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
