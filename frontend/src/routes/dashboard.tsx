import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Users,
  Hammer,
  Wallet,
  CircleDollarSign,
  Receipt,
  ArrowRight,
  CalendarClock,
} from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { StatCard } from "@/components/StatCard";
import { StickCard } from "@/components/StickCard";
import { ClientDetailSheet } from "@/components/ClientDetailSheet";
import { JobDetailSheet } from "@/components/JobDetailSheet";
import { StatusPill } from "@/components/StatusPill";
import { useClients } from "@/context/clients-context";
import { useJobs } from "@/context/jobs-context";
import type { Client } from "@/data/clients";
import type { Job } from "@/data/jobs";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchExpensesForMonth, fetchPaymentsForMonth } from "@/lib/api";
import { cachedQueryOptions, queryKeys } from "@/lib/query-cache";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Stickly Client Manager" },
      {
        name: "description",
        content:
          "See total clients, pending work and outstanding payments at a glance on your cozy craft-table dashboard.",
      },
      { property: "og:title", content: "Dashboard — Stickly Client Manager" },
      {
        property: "og:description",
        content:
          "Total clients, pending work and outstanding payments at a glance.",
      },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { clients, loading: clientsLoading } = useClients();
  const { jobs, loading: jobsLoading } = useJobs();
  const [selected, setSelected] = useState<Client | null>(null);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [hasMounted, setHasMounted] = useState(false);
  const month = new Date().toISOString().slice(0, 7);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  const financeQuery = useQuery(
    cachedQueryOptions("finance", {
      queryKey: queryKeys.finance.dashboard(month),
      queryFn: async () => {
        const [expenses, payments] = await Promise.all([
          fetchExpensesForMonth(month),
          fetchPaymentsForMonth(month),
        ]);
        return { expenses, payments };
      },
      enabled: hasMounted,
    }),
  );
  const expenses = financeQuery.data?.expenses || [];
  const payments = financeQuery.data?.payments || [];
  const financeLoading =
    !hasMounted || (financeQuery.isPending && financeQuery.data === undefined);

  const jobsThisMonth = jobs.filter((job) =>
    job.scheduledDate.startsWith(month),
  ).length;
  const today = new Date().toLocaleDateString("en-CA");
  const overdueJobs = jobs.filter(
    (job) =>
      job.dueDate < today &&
      !["completed", "done"].includes(job.status.toLowerCase()),
  ).length;
  const unpaidPayments = payments
    .filter((payment) => payment.status !== "paid")
    .reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);
  const paidPayments = payments
    .filter((payment) => payment.status === "paid")
    .reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);
  const monthExpenses = expenses.reduce(
    (sum, expense) => sum + (Number(expense.amount) || 0),
    0,
  );
  const monthRevenue = paidPayments - monthExpenses;
  const dueJobs = jobs
    .filter((job) => job.dueDate <= today)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 10);

  return (
    <PageShell
      title="Dashboard"
      subtitle="A quick look at your craft table today."
    >
      {clientsLoading || jobsLoading || financeLoading ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 7 }).map((_, index) => (
            <Skeleton
              key={index}
              variant="box"
              className="h-28"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard
            label="Total clients"
            value={`${clients.length}`}
            icon={Users}
            tint="bg-sage/45"
          />
          <StatCard
            label="Jobs this month"
            value={`${jobsThisMonth}`}
            icon={Hammer}
            tint="bg-amber-soft/45"
          />
          <StatCard
            label="Overdue jobs"
            value={`${overdueJobs}`}
            icon={Wallet}
            tint="bg-rose/45"
          />
          <StatCard
            label="Unpaid payments this month"
            value={`$${unpaidPayments.toLocaleString()}`}
            icon={CircleDollarSign}
            tint="bg-bluebell/45"
          />
          <StatCard
            label="Paid payments this month"
            value={`$${paidPayments.toLocaleString()}`}
            icon={Receipt}
            tint="bg-accent/60"
          />
          <StatCard
            label="Expenses this month"
            value={`$${monthExpenses.toLocaleString()}`}
            icon={Receipt}
            tint="bg-amber-soft/45"
          />
          <StatCard
            label="Revenue this month"
            value={`$${monthRevenue.toLocaleString()}`}
            icon={CircleDollarSign}
            tint="bg-sage/45"
          />
        </div>
      )}

      <section className="mt-10">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-lg font-bold tracking-wide">
            Due work
          </h2>

          <Link
            to="/jobs"
            className="inline-flex items-center gap-1.5 rounded-full bg-card px-4 py-2 text-xs font-semibold craft-shadow"
          >
            All jobs <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {jobsLoading ? (
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton
                key={index}
                variant="box"
                className="h-[76px] rounded-[1.75rem]"
              />
            ))}
          </div>
        ) : dueJobs.length === 0 ? (
          <p className="mt-6 rounded-[1.75rem] bg-card px-5 py-4 text-sm text-muted-foreground craft-shadow">
            No work is due yet.
          </p>
        ) : (
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {dueJobs.map((job) => {
              const client = clients.find((item) => item.id === job.clientId);
              const isOverdue = job.dueDate < today;

              return (
                <button
                  key={job.id}
                  type="button"
                  onClick={() => setSelectedJob(job)}
                  className="flex min-w-0 items-center gap-3 rounded-[1.75rem] bg-card px-4 py-3 text-left craft-shadow transition-transform hover:-translate-y-0.5 hover:craft-shadow-lift focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose/50 text-foreground">
                    <CalendarClock className="h-5 w-5" />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display text-sm font-bold tracking-wide">
                      {client?.name ?? "Client"} #{job.number}
                    </span>

                    <span className="block truncate text-xs text-muted-foreground">
                      {job.jobGroup?.title ?? job.title}
                    </span>
                  </span>

                  <span className="flex shrink-0 flex-col items-end gap-1">
                    <StatusPill status={job.status} />

                    <span className="text-[10px] font-bold tracking-wide text-destructive uppercase">
                      {isOverdue ? "Overdue" : "Due today"}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <section className="mt-10">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-lg font-bold tracking-wide">
            Recent sticks
          </h2>

          <Link
            to="/clients"
            className="inline-flex items-center gap-1.5 rounded-full bg-card px-4 py-2 text-xs font-semibold craft-shadow"
          >
            All clients <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {clientsLoading ? (
          <div className="mt-6 flex flex-wrap gap-6">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton
                key={index}
                variant="box"
                className="h-64 w-40"
              />
            ))}
          </div>
        ) : (
          <div className="mt-6 flex flex-wrap justify-center gap-6 sm:justify-start">
            {clients.slice(0, 4).map((client) => (
              <StickCard
                key={client.id}
                client={client}
                onSelect={setSelected}
              />
            ))}
          </div>
        )}
      </section>

      <ClientDetailSheet
        client={selected}
        onOpenChange={(o) => !o && setSelected(null)}
      />

      <JobDetailSheet
        job={selectedJob}
        onOpenChange={(open) => !open && setSelectedJob(null)}
      />
    </PageShell>
  );
}
