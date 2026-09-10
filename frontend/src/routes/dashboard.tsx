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
} from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { StatCard } from "@/components/StatCard";
import { StickCard } from "@/components/StickCard";
import { ClientDetailSheet } from "@/components/ClientDetailSheet";
import { useClients } from "@/context/clients-context";
import type { Client } from "@/data/clients";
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
  const [selected, setSelected] = useState<Client | null>(null);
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

  const pendingWork = clients.filter((c) => c.status === "pending-work").length;
  const pendingPayment = clients.filter(
    (c) => c.status === "pending-payment",
  ).length;
  const monthSpend = expenses.reduce(
    (sum, expense) => sum + (Number(expense.amount) || 0),
    0,
  );
  const outstanding =
    payments
      .filter((payment) => payment.status !== "paid")
      .reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0) +
    expenses
      .filter((expense) => expense.status !== "paid")
      .reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0);

  return (
    <PageShell
      title="Dashboard"
      subtitle="A quick look at your craft table today."
    >
      {clientsLoading || financeLoading ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton
              key={index}
              variant="box"
              className="h-28"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          <StatCard
            label="Total clients"
            value={`${clients.length}`}
            icon={Users}
            tint="bg-sage/45"
          />
          <StatCard
            label="Pending work"
            value={`${pendingWork}`}
            icon={Hammer}
            tint="bg-amber-soft/45"
          />
          <StatCard
            label="Pending payment"
            value={`${pendingPayment}`}
            icon={Wallet}
            tint="bg-rose/45"
          />
          <StatCard
            label="Outstanding"
            value={`$${outstanding.toLocaleString()}`}
            icon={CircleDollarSign}
            tint="bg-bluebell/45"
          />
          <StatCard
            label="Spend this month"
            value={`$${monthSpend.toLocaleString()}`}
            icon={Receipt}
            tint="bg-accent/60"
          />
        </div>
      )}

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
    </PageShell>
  );
}
