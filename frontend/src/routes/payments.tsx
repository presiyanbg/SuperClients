import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/PageShell";
import { useClients } from "@/context/clients-context";
import { useJobs } from "@/context/jobs-context";
import { rebillAmount } from "@/data/expenses";
import { paintForIndex } from "@/data/themes";
import { useTheme } from "@/context/theme-context";
import { cn } from "@/lib/utils";
import { fetchPayments } from "@/lib/api";

export const Route = createFileRoute("/payments")({
  head: () => ({
    meta: [
      { title: "Payments — Stickly Client Manager" },
      {
        name: "description",
        content:
          "A soft, simple ledger of every deposit, milestone and invoice across all of your clients.",
      },
      { property: "og:title", content: "Payments — Stickly Client Manager" },
      {
        property: "og:description",
        content: "Every deposit, milestone and invoice in one gentle ledger.",
      },
    ],
  }),
  component: PaymentsPage,
});

type LedgerRow = {
  id: string;
  label: string;
  amount: number;
  date: string;
  paid: boolean;
  clientId: string;
  clientName: string;
  kind: "payment" | "expense";
  expenseId?: string;
};

function PaymentsPage() {
  const { clients, paintIndex } = useClients();
  const { jobs, expenses, updateExpense } = useJobs();
  const { theme } = useTheme();
  const [apiPayments, setApiPayments] = useState<LedgerRow[] | null>(null);

  useEffect(() => {
    fetchPayments()
      .then((payments) => {
        if (Array.isArray(payments)) {
          setApiPayments(
            payments.map((payment: any) => ({
              id: `pay-${payment.id}`,
              label: payment.label,
              amount: Number(payment.amount) || 0,
              date: payment.date || "",
              paid: !!payment.paid,
              clientId: payment.clientId || payment.client_id || "",
              clientName:
                clients.find((client) => client.id === (payment.clientId || payment.client_id))?.name ||
                "Unknown client",
              kind: "payment" as const,
            })),
          );
        }
      })
      .catch(() => setApiPayments(null));
  }, [clients]);

  const demoPaymentRows: LedgerRow[] = clients.flatMap((c) =>
    c.payments.map((p) => ({
      id: `pay-${p.id}`,
      label: p.label,
      amount: p.amount,
      date: p.date,
      paid: p.paid,
      clientId: c.id,
      clientName: c.name,
      kind: "payment" as const,
    })),
  );
  const paymentRows = apiPayments ?? demoPaymentRows;

  const expenseRows: LedgerRow[] = expenses
    .filter((e) => e.billable)
    .flatMap((e) => {
      const job = jobs.find((j) => j.id === e.jobId);
      const client = job ? clients.find((c) => c.id === job.clientId) : undefined;
      if (!job || !client) return [];
      return [
        {
          id: `exp-${e.id}`,
          label: `${e.label} · Expense · rebilled (job #${job.number})`,
          amount: rebillAmount(e),
          date: e.date,
          paid: !!e.rebillPaid,
          clientId: client.id,
          clientName: client.name,
          kind: "expense" as const,
          expenseId: e.id,
        },
      ];
    });

  const rows = [...paymentRows, ...expenseRows].sort((a, b) =>
    a.date === b.date ? a.clientName.localeCompare(b.clientName) : a.date < b.date ? 1 : -1,
  );

  const due = rows.filter((r) => !r.paid).reduce((s, r) => s + r.amount, 0);
  const paid = rows.filter((r) => r.paid).reduce((s, r) => s + r.amount, 0);

  return (
    <PageShell title="Payments" subtitle="A gentle ledger of what's in and what's owed.">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-3xl bg-sage/35 p-5">
          <p className="text-xs font-semibold text-muted-foreground">Collected</p>
          <p className="mt-1 font-display text-2xl font-bold">${paid.toLocaleString()}</p>
        </div>
        <div className="rounded-3xl bg-rose/35 p-5">
          <p className="text-xs font-semibold text-muted-foreground">Still owed</p>
          <p className="mt-1 font-display text-2xl font-bold">${due.toLocaleString()}</p>
        </div>
      </div>

      <ul className="mt-8 space-y-3">
        {rows.map((row) => (
          <li
            key={row.id}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-3xl bg-card px-5 py-4 craft-shadow"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span
                aria-hidden
                className={cn(
                  "h-9 w-4 shrink-0 rounded-t-sm rounded-b-xl",
                  paintForIndex(paintIndex(row.clientId), theme).bg,
                )}
              />
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold">{row.clientName}</span>
                <span className="block truncate text-[11px] text-muted-foreground">
                  {row.label} · {row.date}
                </span>
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <span className="font-display text-sm font-bold">
                ${row.amount.toLocaleString()}
              </span>
              {row.kind === "expense" ? (
                <button
                  type="button"
                  onClick={() =>
                    row.expenseId && updateExpense(row.expenseId, { rebillPaid: !row.paid })
                  }
                  className={cn(
                    "rounded-full px-3 py-1 text-[11px] font-semibold transition-colors",
                    row.paid ? "bg-sage/45" : "bg-rose/45",
                  )}
                >
                  {row.paid ? "Paid" : "Due"}
                </button>
              ) : (
                <span
                  className={cn(
                    "rounded-full px-3 py-1 text-[11px] font-semibold",
                    row.paid ? "bg-sage/45" : "bg-rose/45",
                  )}
                >
                  {row.paid ? "Paid" : "Due"}
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>

      {rows.length === 0 && (
        <p className="mt-16 text-center text-sm text-muted-foreground">No payments recorded yet.</p>
      )}
    </PageShell>
  );
}
