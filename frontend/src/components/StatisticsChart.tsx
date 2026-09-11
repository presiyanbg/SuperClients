import {
  Bar,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  BarChart,
} from "recharts";
import type { StatisticsMonth } from "@/lib/api";

const monthFormatter = new Intl.DateTimeFormat("en", { month: "short" });
const currencyFormatter = new Intl.NumberFormat("en", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export function StatisticsChart({ months }: { months: StatisticsMonth[] }) {
  const data = months.map((item) => ({
    ...item,
    label: monthFormatter.format(new Date(2020, item.month - 1, 1)),
  }));

  return (
    <section className="rounded-3xl bg-card p-5 craft-shadow sm:p-6">
      <h2 className="font-display text-lg font-bold tracking-wide">
        Monthly overview
      </h2>

      <div
        className="mt-5 h-72"
        aria-label="Monthly payments, revenue, and expenses chart"
      >
        <ResponsiveContainer
          width="100%"
          height="100%"
        >
          <BarChart data={data}>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) => `$${value}`}
            />
            <Tooltip
              formatter={(value: number) => currencyFormatter.format(value)}
            />
            <Legend />
            <Bar
              dataKey="payments"
              name="Payments"
              fill="#8eb9b1"
              radius={[5, 5, 0, 0]}
            />
            <Bar
              dataKey="expenses"
              name="Expenses"
              fill="#e1a98b"
              radius={[5, 5, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div
        className="mt-4 h-48"
        aria-label="Monthly revenue chart"
      >
        <ResponsiveContainer
          width="100%"
          height="100%"
        >
          <LineChart data={data}>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) => `$${value}`}
            />
            <Tooltip
              formatter={(value: number) => currencyFormatter.format(value)}
            />
            <Line
              type="monotone"
              dataKey="revenue"
              name="Revenue"
              stroke="#9e8bc2"
              strokeWidth={3}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[38rem] text-left text-sm">
          <thead className="border-b border-border text-xs text-muted-foreground">
            <tr>
              <th className="px-2 py-3 font-medium">Month</th>
              <th className="px-2 py-3 text-right font-medium">Payments</th>
              <th className="px-2 py-3 text-right font-medium">Revenue</th>
              <th className="px-2 py-3 text-right font-medium">Expenses</th>
            </tr>
          </thead>
          <tbody>
            {data.map((item) => (
              <tr
                key={item.month}
                className="border-b border-border/60 last:border-0"
              >
                <td className="px-2 py-3 font-medium">{item.label}</td>
                <td className="px-2 py-3 text-right tabular-nums">
                  {currencyFormatter.format(item.payments)}
                </td>
                <td className="px-2 py-3 text-right tabular-nums">
                  {currencyFormatter.format(item.revenue)}
                </td>
                <td className="px-2 py-3 text-right tabular-nums">
                  {currencyFormatter.format(item.expenses)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
