import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  CircleDollarSign,
  ClipboardList,
  Receipt,
  RefreshCw,
  Users,
  Wallet,
} from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { StatCard } from "@/components/StatCard";
import { StatisticsChart } from "@/components/StatisticsChart";
import { StatisticsSkeleton } from "@/components/StatisticsSkeleton";
import { fetchStatistics } from "@/lib/api";
import { cachedQueryOptions, queryKeys } from "@/lib/query-cache";

export const Route = createFileRoute("/statistics")({
  component: StatisticsPage,
  head: () => ({
    meta: [{ title: "Statistics — Stickly Client Manager" }],
  }),
});

const currencyFormatter = new Intl.NumberFormat("en", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

function StatisticsPage() {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  const statisticsQuery = useQuery(
    cachedQueryOptions("statistics", {
      queryKey: queryKeys.statistics(year),
      queryFn: () => fetchStatistics(year),
      enabled: hasMounted,
    }),
  );
  const statistics = statisticsQuery.data;
  const loading = !hasMounted || (statisticsQuery.isPending && !statistics);
  const hasActivity =
    statistics &&
    (statistics.total_clients > 0 ||
      statistics.total_tasks > 0 ||
      statistics.total_payments > 0 ||
      statistics.total_expenses > 0);

  return (
    <PageShell
      title="Statistics"
      subtitle="Your yearly business picture, made simple."
      action={
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 rounded-full bg-card px-4 py-2 text-sm font-semibold craft-shadow">
            <span className="text-muted-foreground">Year</span>
            <select
              data-testid="statistics-year-select"
              value={year}
              onChange={(event) => setYear(Number(event.target.value))}
              className="bg-transparent outline-none"
              aria-label="Select statistics year"
            >
              {Array.from({ length: 6 }, (_, index) => currentYear - index).map(
                (option) => (
                  <option
                    key={option}
                    value={option}
                  >
                    {option}
                  </option>
                ),
              )}
            </select>
          </label>

          <button
            type="button"
            onClick={() => statisticsQuery.refetch()}
            disabled={statisticsQuery.isFetching}
            className="grid h-10 w-10 place-items-center rounded-full bg-card craft-shadow disabled:opacity-60"
            aria-label="Refresh statistics"
          >
            <RefreshCw
              className={
                statisticsQuery.isFetching ? "h-4 w-4 animate-spin" : "h-4 w-4"
              }
            />
          </button>
        </div>
      }
    >
      {loading ? (
        <StatisticsSkeleton />
      ) : statistics ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard
              label="Clients"
              value={String(statistics.total_clients)}
              icon={Users}
              tint="bg-sage/45"
            />
            <StatCard
              label="Tasks"
              value={String(statistics.total_tasks)}
              icon={ClipboardList}
              tint="bg-amber-soft/45"
            />
            <StatCard
              label="Payments"
              value={currencyFormatter.format(statistics.total_payments)}
              icon={Wallet}
              tint="bg-bluebell/45"
            />
            <StatCard
              label="Revenue"
              value={currencyFormatter.format(statistics.total_revenue)}
              icon={CircleDollarSign}
              tint="bg-accent/60"
            />
            <StatCard
              label="Expenses"
              value={currencyFormatter.format(statistics.total_expenses)}
              icon={Receipt}
              tint="bg-rose/45"
            />
          </div>

          {hasActivity ? (
            <div className="mt-8">
              <StatisticsChart months={statistics.monthly_breakdown} />
            </div>
          ) : (
            <div className="mt-8 rounded-3xl bg-card px-6 py-14 text-center craft-shadow">
              <h2 className="font-display text-lg font-bold tracking-wide">
                No activity in {year}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Add clients, tasks, payments, or expenses to see your yearly
                picture.
              </p>
            </div>
          )}
        </>
      ) : null}
    </PageShell>
  );
}
