import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Trash2 } from "lucide-react";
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
import { rebillAmount, type Expense } from "@/data/expenses";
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
          "A soft, simple ledger of every payment and rebillable expense across all of your clients.",
      },
      { property: "og:title", content: "Finances — Stickly Client Manager" },
      {
        property: "og:description",
        content: "Every payment and rebillable expense in one gentle ledger.",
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

  const expenseRows: LedgerRow[] = expenses
    .filter((expense) => expense.billable)
    .flatMap((expense) => {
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
          amount: rebillAmount(expense),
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

  const rows = [...paymentRows, ...expenseRows].sort((a, b) =>
    a.date === b.date
      ? a.clientName.localeCompare(b.clientName)
      : a.date < b.date
        ? 1
        : -1,
  );
  const collected = paymentRows
    .filter((row) => row.paid)
    .reduce((sum, row) => sum + row.amount, 0);
  const paymentsOwed = paymentRows
    .filter((row) => !row.paid)
    .reduce((sum, row) => sum + row.amount, 0);
  const expensesPaid = expenseRows
    .filter((row) => row.paid)
    .reduce((sum, row) => sum + row.amount, 0);
  const expensesOwed = expenseRows
    .filter((row) => !row.paid)
    .reduce((sum, row) => sum + row.amount, 0);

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
      <div className="mb-5 flex justify-end gap-3">
        <AddExpenseDialog />
        <AddPaymentDialog />
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <section>
          <h2 className="mb-3 font-display text-lg font-bold">Payments</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-3xl bg-sage/35 p-5">
              <p className="text-xs font-semibold text-muted-foreground">
                Collected
              </p>
              <p className="mt-1 font-display text-2xl font-bold">
                ${collected.toLocaleString()}
              </p>
            </div>
            <div className="rounded-3xl bg-rose/35 p-5">
              <p className="text-xs font-semibold text-muted-foreground">
                Still owed
              </p>
              <p className="mt-1 font-display text-2xl font-bold">
                ${paymentsOwed.toLocaleString()}
              </p>
            </div>
          </div>
        </section>
        <section>
          <h2 className="mb-3 font-display text-lg font-bold">Expenses</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-3xl bg-sage/35 p-5">
              <p className="text-xs font-semibold text-muted-foreground">
                Paid
              </p>
              <p className="mt-1 font-display text-2xl font-bold">
                ${expensesPaid.toLocaleString()}
              </p>
            </div>
            <div className="rounded-3xl bg-rose/35 p-5">
              <p className="text-xs font-semibold text-muted-foreground">
                Still owed
              </p>
              <p className="mt-1 font-display text-2xl font-bold">
                ${expensesOwed.toLocaleString()}
              </p>
            </div>
          </div>
        </section>
      </div>

      <div className="mt-8 grid items-start gap-8 md:grid-cols-2">
        <section>
          <h2 className="mb-3 font-display text-lg font-bold">Payments</h2>
          {loading ? (
            <LedgerSkeleton />
          ) : (
            <ul className="space-y-3">{paymentRows.map(renderRow)}</ul>
          )}
          {!loading && paymentRows.length === 0 && (
            <p className="rounded-3xl bg-card px-5 py-8 text-center text-sm text-muted-foreground">
              No payments recorded yet.
            </p>
          )}
        </section>
        <section>
          <h2 className="mb-3 font-display text-lg font-bold">Expenses</h2>
          {loading ? (
            <LedgerSkeleton />
          ) : (
            <ul className="space-y-3">{expenseRows.map(renderRow)}</ul>
          )}
          {!loading && expenseRows.length === 0 && (
            <p className="rounded-3xl bg-card px-5 py-8 text-center text-sm text-muted-foreground">
              No rebillable expenses recorded yet.
            </p>
          )}
        </section>
      </div>
    </PageShell>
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
