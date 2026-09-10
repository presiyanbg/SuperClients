import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { PageShell } from "@/components/PageShell";
import { AddPaymentDialog } from "@/components/AddPaymentDialog";
import { AddExpenseDialog } from "@/components/AddExpenseDialog";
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
import { useClients } from "@/context/clients-context";
import { useJobs } from "@/context/jobs-context";
import { type JobPayment } from "@/data/jobs";
import { type Expense } from "@/data/expenses";
import { paintForIndex } from "@/data/themes";
import { useTheme } from "@/context/theme-context";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/finances")({
  head: () => ({
    meta: [
      { title: "Finances — Stickly Client Manager" },
      {
        name: "description",
        content:
          "A soft, simple ledger of every payment and expense across all of your clients.",
      },
      { property: "og:title", content: "Finances — Stickly Client Manager" },
      {
        property: "og:description",
        content: "Every payment and expense in one gentle ledger.",
      },
    ],
  }),
  component: FinancesPage,
});

type LedgerRow = {
  id: string;
  label: string;
  jobLabel: string;
  amount: number;
  date: string;
  paid: boolean;
  clientId: string;
  clientName: string;
  kind: "payment" | "expense";
  payment?: JobPayment;
  expense?: Expense;
  expenseId?: string;
};

function FinancesPage() {
  const { clients, paintIndex } = useClients();
  const {
    jobs,
    expenses,
    payments,
    loading,
    updateExpense,
    updatePayment,
    removeExpense,
    removePayment,
  } = useJobs();
  const { theme } = useTheme();
  const [selectedMonth, setSelectedMonth] = useState(() =>
    new Date().toISOString().slice(0, 7),
  );

  const paymentRows: LedgerRow[] = payments.map((payment) => ({
    id: `pay-${payment.id}`,
    label: payment.label,
    jobLabel: (() => {
      const job = jobs.find((item) => item.id === payment.jobId);
      return job ? `#${job.number} · ${job.title}` : "No job linked";
    })(),
    amount: payment.amount,
    date: payment.date,
    paid: payment.status === "paid",
    clientId: payment.clientId,
    clientName:
      clients.find((client) => client.id === payment.clientId)?.name ||
      "Unknown client",
    kind: "payment" as const,
    payment,
  }));

  const expenseRows: LedgerRow[] = expenses.flatMap((expense) => {
    const job = jobs.find((item) => item.id === expense.jobId);
    const client = job
      ? clients.find((item) => item.id === job.clientId)
      : undefined;
    if (!job || !client) return [];
    return [
      {
        id: `exp-${expense.id}`,
        label: expense.label,
        jobLabel: `#${job.number} · ${job.title}`,
        amount: expense.amount,
        date: expense.date,
        paid: expense.status === "paid",
        clientId: client.id,
        clientName: client.name,
        kind: "expense" as const,
        expense,
        expenseId: expense.id,
      },
    ];
  });

  const isInSelectedMonth = (row: LedgerRow) =>
    row.date.slice(0, 7) === selectedMonth;
  const selectedPaymentRows = paymentRows.filter(isInSelectedMonth);
  const selectedExpenseRows = expenseRows.filter(isInSelectedMonth);
  const rows = [...selectedPaymentRows, ...selectedExpenseRows].sort((a, b) =>
    a.date === b.date
      ? a.clientName.localeCompare(b.clientName)
      : a.date < b.date
        ? 1
        : -1,
  );
  const monthDate = new Date(`${selectedMonth}-01T00:00:00`);
  const monthLabel = monthDate.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
  const changeMonth = (offset: number) => {
    const nextMonth = new Date(
      monthDate.getFullYear(),
      monthDate.getMonth() + offset,
      1,
    );
    setSelectedMonth(
      `${nextMonth.getFullYear()}-${String(nextMonth.getMonth() + 1).padStart(2, "0")}`,
    );
  };

  const renderRow = (row: LedgerRow) => (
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
          <span className="block truncate text-sm font-bold">{row.label}</span>
          <span className="block truncate text-[11px] text-muted-foreground">
            {row.clientName} · {row.jobLabel} · {row.date}
          </span>
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <span className="font-display text-sm font-bold">
          ${row.amount.toLocaleString()}
        </span>
        <button
          type="button"
          onClick={() =>
            row.kind === "expense"
              ? row.expenseId &&
                void updateExpense(row.expenseId, {
                  status: row.paid ? "due" : "paid",
                })
              : row.payment &&
                void updatePayment(row.payment.id, {
                  status: row.paid ? "due" : "paid",
                  paid: !row.paid,
                })
          }
          className={cn(
            "rounded-full px-3 py-1 text-[11px] font-semibold transition-colors",
            row.paid ? "bg-sage/45" : "bg-rose/45",
          )}
        >
          {row.paid ? "Paid" : "Due"}
        </button>
        {row.kind === "expense" ? (
          <>
            {row.expense && (
              <AddExpenseDialog
                expense={row.expense}
                jobTitle={
                  jobs.find((job) => job.id === row.expense?.jobId)?.title
                }
              />
            )}
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <button
                  type="button"
                  aria-label={`Delete ${row.label}`}
                  className="grid h-8 w-8 place-items-center rounded-full bg-secondary text-muted-foreground transition-colors hover:bg-rose/45 hover:text-foreground"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </AlertDialogTrigger>
              <AlertDialogContent className="rounded-3xl border-none bg-card">
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete expense?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently remove “{row.label}” from the job.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="rounded-full">
                    Cancel
                  </AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() =>
                      row.expenseId && void removeExpense(row.expenseId)
                    }
                    className="rounded-full bg-rose/70 text-foreground hover:bg-rose"
                  >
                    Delete expense
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        ) : (
          row.payment && (
            <>
              <AddPaymentDialog
                payment={row.payment}
                trigger={
                  <button
                    type="button"
                    aria-label={`Edit ${row.label}`}
                    className="grid h-8 w-8 place-items-center rounded-full bg-secondary text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                }
              />
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <button
                    type="button"
                    aria-label={`Delete ${row.label}`}
                    className="grid h-8 w-8 place-items-center rounded-full bg-secondary text-muted-foreground transition-colors hover:bg-rose/45 hover:text-foreground"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </AlertDialogTrigger>
                <AlertDialogContent className="rounded-3xl border-none bg-card">
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete payment?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will permanently remove “{row.label}” from the
                      ledger.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel className="rounded-full">
                      Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => void removePayment(row.payment!.id)}
                      className="rounded-full bg-rose/70 text-foreground hover:bg-rose"
                    >
                      Delete payment
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </>
          )
        )}
      </div>
    </li>
  );

  return (
    <PageShell
      title="Finances"
      subtitle="A gentle view of what's in and what's owed."
    >
      <div className="mb-8 flex items-center justify-between">
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => changeMonth(-1)}
          className="grid h-9 w-9 place-items-center rounded-full bg-secondary text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <h2 className="font-display text-lg font-bold">{monthLabel}</h2>

        <button
          type="button"
          aria-label="Next month"
          onClick={() => changeMonth(1)}
          className="grid h-9 w-9 place-items-center rounded-full bg-secondary text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
      <div className="space-y-8">
        <LedgerTable
          title="Payments"
          rows={selectedPaymentRows}
          loading={loading}
          emptyMessage="No payments recorded this month."
          renderRow={renderRow}
          action={
            <AddPaymentDialog
              trigger={<NewLedgerButton label="New Payment" />}
            />
          }
        />

        <LedgerTable
          title="Expenses"
          rows={selectedExpenseRows}
          loading={loading}
          emptyMessage="No expenses recorded this month."
          renderRow={renderRow}
          action={
            <AddExpenseDialog
              trigger={<NewLedgerButton label="New Expense" />}
            />
          }
        />

        <LedgerTable
          title="Total"
          rows={rows}
          loading={loading}
          emptyMessage="No payments or expenses recorded this month."
          renderRow={renderRow}
        />
      </div>
    </PageShell>
  );
}

function NewLedgerButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground craft-shadow transition-transform hover:-translate-y-0.5"
    >
      <Plus className="h-4 w-4" />
      {label}
    </button>
  );
}

function LedgerTable({
  title,
  rows,
  loading,
  emptyMessage,
  renderRow,
  action,
}: {
  title: string;
  rows: LedgerRow[];
  loading: boolean;
  emptyMessage: string;
  renderRow: (row: LedgerRow) => React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-4">
        <h2 className="font-display text-lg font-bold">{title}</h2>

        {action}
      </div>

      {loading ? (
        <LedgerSkeleton />
      ) : rows.length > 0 ? (
        <ul className="space-y-3">{rows.map(renderRow)}</ul>
      ) : (
        <p className="rounded-3xl bg-card px-5 py-8 text-center text-sm text-muted-foreground">
          {emptyMessage}
        </p>
      )}
    </section>
  );
}

function LedgerSkeleton() {
  return (
    <ul className="space-y-3">
      {Array.from({ length: 3 }).map((_, index) => (
        <li
          key={index}
          className="flex items-center gap-3 rounded-3xl bg-card px-5 py-4 craft-shadow"
        >
          <Skeleton
            variant="circle"
            className="h-9 w-9"
          />
          <div className="flex-1 space-y-2">
            <Skeleton
              variant="line"
              className="h-3 w-2/5"
            />
            <Skeleton
              variant="line"
              className="h-2.5 w-3/5"
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
