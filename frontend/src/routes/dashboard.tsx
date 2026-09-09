import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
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
import { useJobs } from "@/context/jobs-context";
import { rebillAmount } from "@/data/expenses";
import { weekStart } from "@/data/jobs";
import type { Client } from "@/data/clients";
import { Skeleton } from "@/components/ui/skeleton";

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
  const { expenses, loading: jobsLoading } = useJobs();
  const [selected, setSelected] = useState<Client | null>(null);

  const pendingWork = clients.filter((c) => c.status === "pending-work").length;
  const pendingPayment = clients.filter(
    (c) => c.status === "pending-payment",
  ).length;
  const month = weekStart.slice(0, 7);
  const monthSpend = expenses
    .filter((e) => e.date.startsWith(month))
    .reduce((sum, e) => sum + e.amount, 0);
  const outstanding =
    clients
      .flatMap((c) => c.payments)
      .filter((p) => !p.paid)
      .reduce((sum, p) => sum + p.amount, 0) +
    expenses
      .filter((e) => e.billable && !e.rebillPaid)
      .reduce((sum, e) => sum + rebillAmount(e), 0);

  return (
    <PageShell
      title="Dashboard"
      subtitle="A quick look at your craft table today."
    >
      {clientsLoading || jobsLoading ? (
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
