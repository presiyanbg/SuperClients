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
import { TaskDetailSheet } from "@/components/TaskDetailSheet";
import { StatusPill } from "@/components/StatusPill";
import { useClients } from "@/context/clients-context";
import { useTasks } from "@/context/tasks-context";
import type { Client } from "@/data/clients";
import type { Task } from "@/data/tasks";
import { Skeleton } from "@/components/ui/skeleton";
import {
  fetchBalance,
  fetchExpensesForMonth,
  fetchPaymentsForMonth,
} from "@/lib/api";
import { cachedQueryOptions, queryKeys } from "@/lib/query-cache";
import {
  BalanceNudges,
  MonthlyBalanceRecap,
  WeeklyBalanceIndicator,
} from "@/components/WorkLifeBalance";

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
  const { tasks, loading: tasksLoading } = useTasks();
  const [selected, setSelected] = useState<Client | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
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
  const balanceQuery = useQuery(
    cachedQueryOptions("balance", {
      queryKey: queryKeys.balance,
      queryFn: fetchBalance,
      enabled: hasMounted,
    }),
  );
  const expenses = financeQuery.data?.expenses || [];
  const payments = financeQuery.data?.payments || [];
  const financeLoading =
    !hasMounted || (financeQuery.isPending && financeQuery.data === undefined);

  const tasksThisMonth = tasks.filter((task) =>
    task.scheduledDate.startsWith(month),
  ).length;
  const today = new Date().toLocaleDateString("en-CA");
  const overdueTasks = tasks.filter(
    (task) =>
      task.dueDate < today &&
      !["completed", "done"].includes(task.status.toLowerCase()),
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
  const dueTasks = tasks
    .filter((task) => task.dueDate <= today)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 10);

  return (
    <PageShell
      title="Dashboard"
      subtitle="A quick look at your craft table today."
    >
      <section data-onboarding="balance">
        <h2 className="font-display text-lg font-bold tracking-wide">
          Work-life balance
        </h2>

        {balanceQuery.data ? (
          <>
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <WeeklyBalanceIndicator balance={balanceQuery.data} />

              <MonthlyBalanceRecap balance={balanceQuery.data} />
            </div>

            <div className="mt-4">
              <BalanceNudges balance={balanceQuery.data} />
            </div>
          </>
        ) : (
          <Skeleton
            variant="box"
            className="mt-4 h-44 rounded-3xl"
          />
        )}
      </section>

      <section
        data-onboarding="statistics"
        className="mt-10"
      >
        <h2 className="font-display text-lg font-bold tracking-wide">
          Statistics
        </h2>

        {clientsLoading || tasksLoading || financeLoading ? (
          <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 7 }).map((_, index) => (
            <Skeleton
              key={index}
              variant="box"
              className="h-28"
            />
          ))}
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard
            label="Total clients"
            value={`${clients.length}`}
            icon={Users}
            tint="bg-sage/45"
          />
          <StatCard
            label="Tasks this month"
            value={`${tasksThisMonth}`}
            icon={Hammer}
            tint="bg-amber-soft/45"
          />
          <StatCard
            label="Overdue tasks"
            value={`${overdueTasks}`}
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
      </section>

      <section className="mt-10">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-lg font-bold tracking-wide">
            Due work
          </h2>

          <Link
            to="/tasks"
            className="inline-flex items-center gap-1.5 rounded-full bg-card px-4 py-2 text-xs font-semibold craft-shadow"
          >
            All tasks <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {tasksLoading ? (
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton
                key={index}
                variant="box"
                className="h-[76px] rounded-[1.75rem]"
              />
            ))}
          </div>
        ) : dueTasks.length === 0 ? (
          <p className="mt-6 rounded-[1.75rem] bg-card px-5 py-4 text-sm text-muted-foreground craft-shadow">
            No work is due yet.
          </p>
        ) : (
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {dueTasks.map((task) => {
              const client = clients.find((item) => item.id === task.clientId);
              const isOverdue = task.dueDate < today;

              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => setSelectedTask(task)}
                  className="flex min-w-0 items-center gap-3 rounded-[1.75rem] bg-card px-4 py-3 text-left craft-shadow transition-transform hover:-translate-y-0.5 hover:craft-shadow-lift focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose/50 text-foreground">
                    <CalendarClock className="h-5 w-5" />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display text-sm font-bold tracking-wide">
                      {client?.name ?? "Client"} #{task.number}
                    </span>

                    <span className="block truncate text-xs text-muted-foreground">
                      {task.taskGroup?.title ?? task.title}
                    </span>
                  </span>

                  <span className="flex shrink-0 flex-col items-end gap-1">
                    <StatusPill status={task.status} />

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

      <TaskDetailSheet
        task={selectedTask}
        onOpenChange={(open) => !open && setSelectedTask(null)}
      />
    </PageShell>
  );
}
