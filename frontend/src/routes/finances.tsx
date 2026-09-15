import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Download, Pencil, Plus, Trash2 } from "lucide-react";
import {
  forwardRef,
  type ComponentPropsWithoutRef,
  useEffect,
  useState,
} from "react";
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
import { useTasks } from "@/context/tasks-context";
import { type TaskPayment } from "@/data/tasks";
import { type Expense } from "@/data/expenses";
import { paintForIndex } from "@/data/themes";
import { useTheme } from "@/context/theme-context";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchExpensesPage, fetchPaymentsPage } from "@/lib/api";
import { cachedQueryOptions, queryKeys } from "@/lib/query-cache";

export const Route = createFileRoute("/finances")({
  validateSearch: (search: Record<string, unknown>) => ({
    recurringPaymentId: typeof search.recurringPaymentId === "string" ? search.recurringPaymentId : undefined,
    dueDate: typeof search.dueDate === "string" ? search.dueDate : undefined,
    clientId: typeof search.clientId === "string" ? search.clientId : undefined,
    taskId: typeof search.taskId === "string" ? search.taskId : undefined,
    label: typeof search.label === "string" ? search.label : undefined,
    amount: typeof search.amount === "string" ? search.amount : undefined,
  }),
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
  taskLabel: string;
  amount: number;
  date: string;
  paid: boolean;
  clientId: string;
  clientName: string;
  kind: "payment" | "expense";
  payment?: TaskPayment;
  expense?: Expense;
  expenseId?: string;
};

type ApiFinanceRow = {
  id: string;
  clientId?: string;
  client_id?: string;
  taskId?: string | null;
  task_id?: string | null;
  label?: string;
  amount?: number | string;
  date?: string;
  category?: Expense["category"];
  status?: "due" | "paid";
  isRecurring?: boolean;
  recurrenceFrequency?: "weekly" | "biweekly" | "monthly" | null;
  recurrenceEndsAt?: string | null;
};

function FinancesPage() {
  const search = Route.useSearch();
  const { clients, paintIndex } = useClients();
  const { tasks, updateExpense, updatePayment, removeExpense, removePayment } =
    useTasks();
  const { theme } = useTheme();
  const [selectedMonth, setSelectedMonth] = useState(() =>
    new Date().toISOString().slice(0, 7),
  );
  const [paymentPage, setPaymentPage] = useState(1);
  const [expensePage, setExpensePage] = useState(1);
  const [hasMounted, setHasMounted] = useState(false);
  const [clientFilter, setClientFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  useEffect(() => {
    setHasMounted(true);
  }, []);

  const paymentsQuery = useQuery(
    cachedQueryOptions("finance", {
      queryKey: ["finance", "payments", selectedMonth, paymentPage, clientFilter],
      queryFn: () => fetchPaymentsPage(selectedMonth, paymentPage, clientFilter),
      enabled: hasMounted,
    }),
  );
  const expensesQuery = useQuery(
    cachedQueryOptions("finance", {
      queryKey: ["finance", "expenses", selectedMonth, expensePage, clientFilter, categoryFilter],
      queryFn: () => fetchExpensesPage(selectedMonth, expensePage, clientFilter, categoryFilter),
      enabled: hasMounted,
    }),
  );
  const loading =
    !hasMounted ||
    (paymentsQuery.isPending && paymentsQuery.data === undefined) ||
    (expensesQuery.isPending && expensesQuery.data === undefined);
  const payments = (paymentsQuery.data?.payments || []) as ApiFinanceRow[];
  const expenses = (expensesQuery.data?.expenses || []) as ApiFinanceRow[];

  const paymentRows: LedgerRow[] = payments.map((payment) => ({
    id: `pay-${payment.id}`,
    label: payment.label || "Payment",
    taskLabel: (() => {
      const task = tasks.find(
        (item) => item.id === (payment.taskId || payment.task_id),
      );
      return task ? `#${task.number} · ${task.title}` : "No task linked";
    })(),
    amount: Number(payment.amount) || 0,
    date: payment.date || "",
    paid: payment.status === "paid",
    clientId: payment.clientId || payment.client_id || "",
    clientName:
      clients.find(
        (client) => client.id === (payment.clientId || payment.client_id),
      )?.name || "Unknown client",
    kind: "payment" as const,
    payment: {
      id: payment.id,
      clientId: payment.clientId || payment.client_id || "",
      taskId: payment.taskId ?? payment.task_id ?? null,
      label: payment.label || "Payment",
      amount: Number(payment.amount) || 0,
      date: payment.date || "",
      status: payment.status || "due",
      paid: payment.status === "paid",
      isRecurring: payment.isRecurring,
      recurrenceFrequency: payment.recurrenceFrequency,
      recurrenceEndsAt: payment.recurrenceEndsAt,
    },
  }));

  const expenseRows: LedgerRow[] = expenses.map((expense) => {
    const task = tasks.find(
      (item) => item.id === (expense.taskId || expense.task_id),
    );
    const client = clients.find(
      (item) => item.id === (expense.clientId || expense.client_id),
    );
    return {
        id: `exp-${expense.id}`,
        label: expense.label || "Expense",
        taskLabel: task ? `#${task.number} · ${task.title}` : "No task linked",
        amount: Number(expense.amount) || 0,
        date: expense.date || "",
        paid: expense.status === "paid",
        clientId: expense.clientId || expense.client_id || "",
        clientName: client?.name || "Unknown client",
        kind: "expense" as const,
        expense: {
          id: expense.id,
          clientId: expense.clientId || expense.client_id || "",
          taskId: expense.taskId ?? expense.task_id ?? null,
          label: expense.label || "Expense",
          amount: Number(expense.amount) || 0,
          date: expense.date || "",
          category: expense.category || "materials",
          status: expense.status || "due",
        },
        expenseId: expense.id,
    };
  });

  const totalPayments = paymentsQuery.data?.totalAmount || 0;
  const totalExpenses = expensesQuery.data?.totalAmount || 0;
  const totalRevenue = totalPayments - totalExpenses;
  const monthDate = new Date(`${selectedMonth}-01T00:00:00`);
  const monthLabel = monthDate.toLocaleDateString("en-US", {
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
    setPaymentPage(1);
    setExpensePage(1);
  };

  const exportCsv = async (type: "payment" | "expense", all = false) => {
    const [year, month] = selectedMonth.split("-").map(Number);
    const start = all ? "all" : `${selectedMonth}-01`;
    const end = all ? "all" : new Date(year, month, 0).toISOString().slice(0, 10);
    const params = new URLSearchParams();
    if (!all) { params.set("from", start); params.set("to", end); }
    if (clientFilter) params.set("client_id", clientFilter);
    if (categoryFilter) params.set("category", categoryFilter);
    params.set("type", type);
    const token = localStorage.getItem("api_token");
    const response = await fetch(`/api/v1/payments/export?${params}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!response.ok) throw new Error("Could not export finances.");
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement("a");
    link.href = url;
    link.download = `stickly-finances-${start}-to-${end}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const renderRow = (row: LedgerRow) => (
    <li
      key={row.id}
      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-3xl bg-card px-5 py-4 craft-shadow"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden
          className="h-9 w-4 shrink-0 rounded-t-sm rounded-b-xl"
          style={paintForIndex(paintIndex(row.clientId), theme)}
        />
        <span className="min-w-0">
          <span className="block truncate text-sm font-bold">{row.label}</span>
          <span className="block truncate text-[11px] text-muted-foreground">
            {row.clientName} · {row.taskLabel} · {row.date}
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
                taskTitle={
                  tasks.find((task) => task.id === row.expense?.taskId)?.title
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
                    This will permanently remove “{row.label}” from the task.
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
      <div className="mb-6 grid gap-3 sm:grid-cols-2">
        <select
          aria-label="Filter client"
          className="rounded-2xl bg-secondary px-3 py-2 text-sm"
          value={clientFilter}
          onChange={(event) => {
            setClientFilter(event.target.value);
            setPaymentPage(1);
            setExpensePage(1);
          }}
        >
          <option value="">All clients</option>
          {clients.map((client) => (
            <option key={client.id} value={client.id}>
              {client.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter category"
          className="rounded-2xl bg-secondary px-3 py-2 text-sm"
          value={categoryFilter}
          onChange={(event) => {
            setCategoryFilter(event.target.value);
            setExpensePage(1);
          }}
        >
          <option value="">All categories</option>
          {["materials", "travel", "printing", "software", "other"].map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </div>
      <div
        data-onboarding="finances-actions"
        className="space-y-8"
      >
        <LedgerTable
          title="Payments"
          rows={paymentRows}
          loading={loading}
          emptyMessage="No payments recorded this month."
          renderRow={renderRow}
          action={
            <>
              <button
                type="button"
                onClick={() => void exportCsv("payment")}
                className="inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm font-bold"
              >
                <Download className="h-4 w-4" />
                Export payments
              </button>

              <AddPaymentDialog
                recurringPaymentId={search.recurringPaymentId}
                dueDate={search.dueDate}
                prefill={{ clientId: search.clientId, taskId: search.taskId, label: search.label, amount: search.amount }}
                onSaved={() => void paymentsQuery.refetch()}
                trigger={<NewLedgerButton label="New Payment" />}
              />
            </>
          }
          pagination={{
            page: paymentsQuery.data?.currentPage || paymentPage,
            lastPage: paymentsQuery.data?.lastPage || 1,
            onPrevious: () => setPaymentPage((page) => Math.max(1, page - 1)),
            onNext: () => setPaymentPage((page) => page + 1),
          }}
        />

        <LedgerTable
          title="Expenses"
          rows={expenseRows}
          loading={loading}
          emptyMessage="No expenses recorded this month."
          renderRow={renderRow}
          action={
            <>
              <button
                type="button"
                onClick={() => void exportCsv("expense")}
                className="inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm font-bold"
              >
                <Download className="h-4 w-4" />
                Export expenses
              </button>

              <AddExpenseDialog
                onSaved={() => void expensesQuery.refetch()}
                trigger={<NewLedgerButton label="New Expense" />}
              />
            </>
          }
          pagination={{
            page: expensesQuery.data?.currentPage || expensePage,
            lastPage: expensesQuery.data?.lastPage || 1,
            onPrevious: () => setExpensePage((page) => Math.max(1, page - 1)),
            onNext: () => setExpensePage((page) => page + 1),
          }}
        />

        <section>
          <h2 className="mb-3 font-display text-lg font-bold">Total</h2>

          {loading ? (
            <div className="grid gap-3 md:grid-cols-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <Skeleton
                  key={index}
                  variant="box"
                  className="h-24 rounded-3xl"
                />
              ))}
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-3">
              <TotalCard
                label="Total payments"
                amount={totalPayments}
              />

              <TotalCard
                label="Total expenses"
                amount={totalExpenses}
              />

              <TotalCard
                label="Total revenue"
                amount={totalRevenue}
              />
            </div>
          )}
        </section>
      </div>
    </PageShell>
  );
}

function TotalCard({ label, amount }: { label: string; amount: number }) {
  return (
    <div className="rounded-3xl bg-card px-5 py-5 craft-shadow">
      <p className="text-xs font-semibold text-muted-foreground">{label}</p>

      <p className="mt-1 font-display text-2xl font-bold">
        ${amount.toLocaleString()}
      </p>
    </div>
  );
}

const NewLedgerButton = forwardRef<
  HTMLButtonElement,
  ComponentPropsWithoutRef<"button"> & { label: string }
>(({ label, ...props }, ref) => (
  <button
    ref={ref}
    type="button"
    {...props}
    className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground craft-shadow transition-transform hover:-translate-y-0.5"
  >
    <Plus className="h-4 w-4" />
    {label}
  </button>
));

function LedgerTable({
  title,
  rows,
  loading,
  emptyMessage,
  renderRow,
  action,
  pagination,
}: {
  title: string;
  rows: LedgerRow[];
  loading: boolean;
  emptyMessage: string;
  renderRow: (row: LedgerRow) => React.ReactNode;
  action?: React.ReactNode;
  pagination?: {
    page: number;
    lastPage: number;
    onPrevious: () => void;
    onNext: () => void;
  };
}) {
  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-4">
        <h2 className="font-display text-lg font-bold">{title}</h2>

        <div className="flex items-center gap-2">
          {action}
        </div>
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

      {pagination && pagination.lastPage > 1 && (
        <div className="mt-4 flex items-center justify-end gap-3 text-sm font-semibold">
          <button
            type="button"
            aria-label={`Previous ${title} page`}
            disabled={pagination.page === 1}
            onClick={pagination.onPrevious}
            className="grid h-8 w-8 place-items-center rounded-full bg-secondary text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <span>
            Page {pagination.page} of {pagination.lastPage}
          </span>

          <button
            type="button"
            aria-label={`Next ${title} page`}
            disabled={pagination.page === pagination.lastPage}
            onClick={pagination.onNext}
            className="grid h-8 w-8 place-items-center rounded-full bg-secondary text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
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
