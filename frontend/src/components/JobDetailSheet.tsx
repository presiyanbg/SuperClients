import { useState } from "react";
import {
  CalendarCheck,
  CalendarClock,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { StatusPill } from "./StatusPill";
import { GooglyEyes } from "./GooglyEyes";
import { formatHour, type Job, type JobPayment } from "@/data/jobs";
import {
  categoryLabels,
  expenseCategories,
  rebillAmount,
  type Expense,
  type ExpenseCategory,
} from "@/data/expenses";
import { paintForIndex } from "@/data/themes";
import { useClients } from "@/context/clients-context";
import { useJobs } from "@/context/jobs-context";
import { useTheme } from "@/context/theme-context";
import { cn } from "@/lib/utils";
import { AddJobDialog } from "./AddJobDialog";

const fieldClass =
  "w-full rounded-2xl border-none bg-secondary px-4 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/40";

const money = (n: number) =>
  n.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export function JobDetailSheet({
  job,
  onOpenChange,
  onJobAdded,
}: {
  job: Job | null;
  onOpenChange: (open: boolean) => void;
  onJobAdded?: () => void | Promise<void>;
}) {
  const { clients, paintIndex } = useClients();
  const { theme } = useTheme();
  const { expensesForJob, totalsForJobId, payments } = useJobs();
  const client = job ? clients.find((c) => c.id === job.clientId) : null;
  const paint = job ? paintForIndex(paintIndex(job.clientId), theme) : null;
  const rows = job ? expensesForJob(job.id) : [];
  const paymentRows = job
    ? payments.filter((payment) => payment.jobId === job.id)
    : [];
  const totals = job ? totalsForJobId(job.id) : null;

  const day = job
    ? new Date(`${job.scheduledDate}T00:00:00`).toLocaleDateString(undefined, {
        weekday: "long",
        day: "numeric",
        month: "long",
      })
    : "";
  const dueDay = job
    ? new Date(`${job.dueDate}T00:00:00`).toLocaleDateString(undefined, {
        weekday: "long",
        day: "numeric",
        month: "long",
      })
    : "";

  return (
    <Sheet
      open={!!job}
      onOpenChange={onOpenChange}
    >
      <SheetContent
        side="right"
        className="w-full overflow-y-auto border-none bg-background p-0 sm:max-w-md"
      >
        {job && (
          <div className="p-6">
            <div
              className={cn(
                "group flex flex-col items-center rounded-t-[2rem] rounded-b-[3rem] px-6 py-6 craft-shadow",
                paint?.bg,
                paint?.text,
              )}
            >
              <GooglyEyes />
              <SheetHeader className="items-center space-y-1 p-0">
                <SheetTitle className="mt-3 font-display text-xl font-bold tracking-wide">
                  {client?.name ?? "Client"} · #{job.number}
                </SheetTitle>
              </SheetHeader>
              <p className="text-xs font-medium opacity-80">{job.title}</p>
              <StatusPill
                status={job.status}
                className="mt-3 bg-card/80"
              />
              <AddJobDialog
                job={job}
                onJobAdded={onJobAdded}
                trigger={
                  <button
                    type="button"
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-card/80 px-4 py-2 text-xs font-bold text-foreground transition-colors hover:bg-card"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit job
                  </button>
                }
              />
            </div>

            <div className="mt-6 flex items-center gap-3 rounded-2xl bg-card px-4 py-3 craft-shadow">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent/60 text-foreground/70">
                <CalendarClock className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-[11px] text-muted-foreground">
                  Scheduled
                </span>
                <span className="block truncate text-sm font-semibold">
                  {job.hour === null
                    ? `${day} · Unassigned`
                    : `${day} · ${formatHour(job.hour)}–${formatHour(job.hour + Math.max(1, job.duration))}`}
                </span>
              </span>
            </div>

            <div className="mt-3 flex items-center gap-3 rounded-2xl bg-card px-4 py-3 craft-shadow">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-rose/35 text-foreground/70">
                <CalendarCheck className="h-4 w-4" />
              </span>

              <span className="min-w-0">
                <span className="block text-[11px] text-muted-foreground">
                  Due
                </span>

                <span className="block truncate text-sm font-semibold">
                  {dueDay}
                </span>
              </span>
            </div>

            <AddPaymentForm
              jobId={job.id}
              clientId={job.clientId}
              defaultDate={job.scheduledDate}
            />

            <section className="mt-4 rounded-3xl bg-card p-5 craft-shadow">
              <h4 className="font-display text-sm font-bold tracking-wide">
                Payments
              </h4>

              {paymentRows.length === 0 ? (
                <p className="mt-3 text-xs text-muted-foreground">
                  No payments recorded yet.
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {paymentRows.map((payment) => (
                    <PaymentRow
                      key={payment.id}
                      payment={payment}
                    />
                  ))}
                </ul>
              )}
            </section>

            <AddExpenseForm
              jobId={job.id}
              defaultDate={job.scheduledDate}
            />

            <section className="mt-4 rounded-3xl bg-card p-5 craft-shadow">
              <h4 className="font-display text-sm font-bold tracking-wide">
                Expenses
              </h4>

              {rows.length === 0 ? (
                <p className="mt-3 text-xs text-muted-foreground">
                  No expenses on this job yet.
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {rows.map((expense) => (
                    <ExpenseRow
                      key={expense.id}
                      expense={expense}
                    />
                  ))}
                </ul>
              )}

              {totals && (
                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <Total
                    label="Spend"
                    value={totals.spend}
                    tint="bg-accent/50"
                  />
                  <Total
                    label="Billable"
                    value={totals.billable}
                    tint="bg-sage/40"
                  />
                  <Total
                    label="Absorbed"
                    value={totals.absorbed}
                    tint="bg-rose/35"
                  />
                </div>
              )}
            </section>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

function Total({
  label,
  value,
  tint,
}: {
  label: string;
  value: number;
  tint: string;
}) {
  return (
    <div className={cn("rounded-2xl px-2 py-3", tint)}>
      <p className="text-[10px] font-semibold text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-display text-sm font-bold">${money(value)}</p>
    </div>
  );
}

function ExpenseRow({ expense }: { expense: Expense }) {
  const { updateExpense, removeExpense } = useJobs();

  return (
    <li className="rounded-2xl bg-secondary/70 px-3.5 py-3">
      <div className="flex items-start justify-between gap-3">
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">
            {expense.label}
          </span>
          <span className="block text-[11px] text-muted-foreground">
            {categoryLabels[expense.category]} · {expense.date}
          </span>
        </span>
        <span className="shrink-0 text-right">
          <span className="block font-display text-sm font-bold">
            ${money(expense.amount)}
          </span>
          {expense.billable && (expense.markup ?? 0) > 0 && (
            <span className="block text-[10px] text-muted-foreground">
              rebill ${money(rebillAmount(expense))}
            </span>
          )}
        </span>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-pressed={expense.billable}
          onClick={() =>
            updateExpense(expense.id, { billable: !expense.billable })
          }
          className={cn(
            "rounded-full px-3 py-1 text-[10px] font-semibold transition-colors",
            expense.billable
              ? "bg-primary text-primary-foreground"
              : "bg-card text-muted-foreground hover:bg-accent",
          )}
        >
          {expense.billable ? "Billable" : "Absorbed"}
        </button>

        {expense.billable && (
          <button
            type="button"
            onClick={() =>
              updateExpense(expense.id, { rebillPaid: !expense.rebillPaid })
            }
            className={cn(
              "rounded-full px-3 py-1 text-[10px] font-semibold transition-colors",
              expense.rebillPaid ? "bg-sage/55" : "bg-rose/45",
            )}
          >
            {expense.rebillPaid ? "Paid" : "Due"}
          </button>
        )}

        <button
          type="button"
          aria-label={`Remove ${expense.label}`}
          onClick={() => removeExpense(expense.id)}
          className="ml-auto grid h-7 w-7 place-items-center rounded-full bg-card text-muted-foreground transition-colors hover:bg-rose/45 hover:text-foreground"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </li>
  );
}

function PaymentRow({ payment }: { payment: JobPayment }) {
  const { updatePayment, removePayment } = useJobs();

  return (
    <li className="rounded-2xl bg-secondary/70 px-3.5 py-3">
      <div className="flex items-start justify-between gap-3">
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">
            {payment.label}
          </span>
          <span className="block text-[11px] text-muted-foreground">
            {payment.date || "No date"}
          </span>
        </span>
        <span className="shrink-0 text-right">
          <span className="block font-display text-sm font-bold">
            ${money(payment.amount)}
          </span>
        </span>
      </div>

      <div className="mt-2.5 flex items-center gap-2">
        <button
          type="button"
          aria-pressed={payment.paid}
          onClick={() => updatePayment(payment.id, { paid: !payment.paid })}
          className={cn(
            "rounded-full px-3 py-1 text-[10px] font-semibold transition-colors",
            payment.paid ? "bg-sage/55" : "bg-rose/45",
          )}
        >
          {payment.paid ? "Paid" : "Due"}
        </button>
        <button
          type="button"
          aria-label={`Remove ${payment.label}`}
          onClick={() => removePayment(payment.id)}
          className="ml-auto grid h-7 w-7 place-items-center rounded-full bg-card text-muted-foreground transition-colors hover:bg-rose/45 hover:text-foreground"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </li>
  );
}

function AddPaymentForm({
  jobId,
  clientId,
  defaultDate,
}: {
  jobId: string;
  clientId: string;
  defaultDate: string;
}) {
  const { addPayment } = useJobs();
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(defaultDate);
  const [paid, setPaid] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const value = Number.parseFloat(amount);
    if (!label.trim() || !Number.isFinite(value) || value <= 0) return;
    await addPayment({
      clientId,
      jobId,
      label: label.trim(),
      amount: Math.round(value * 100) / 100,
      date: date || defaultDate,
      paid,
    });
    setLabel("");
    setAmount("");
    setDate(defaultDate);
    setPaid(false);
  };

  return (
    <form
      onSubmit={submit}
      className="mt-4 space-y-3 rounded-3xl bg-sage/35 p-5"
    >
      <h4 className="font-display text-sm font-bold tracking-wide">
        Add payment
      </h4>

      <input
        className={fieldClass}
        value={label}
        onChange={(event) => setLabel(event.target.value)}
        placeholder="Deposit"
        aria-label="Payment label"
        required
      />

      <div className="grid grid-cols-2 gap-3">
        <input
          className={fieldClass}
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          inputMode="decimal"
          placeholder="500.00"
          aria-label="Payment amount"
          required
        />
        <input
          type="date"
          className={fieldClass}
          value={date}
          onChange={(event) => setDate(event.target.value)}
          aria-label="Payment date"
        />
      </div>

      <label className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
        <input
          type="checkbox"
          checked={paid}
          onChange={(event) => setPaid(event.target.checked)}
          className="h-4 w-4 rounded-md accent-primary"
        />
        Mark as paid
      </label>

      <button
        type="submit"
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground craft-shadow transition-transform hover:-translate-y-0.5"
      >
        <Plus className="h-4 w-4" /> Add payment
      </button>
    </form>
  );
}

function AddExpenseForm({
  jobId,
  defaultDate,
}: {
  jobId: string;
  defaultDate: string;
}) {
  const { addExpense } = useJobs();
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(defaultDate);
  const [category, setCategory] = useState<ExpenseCategory>("materials");
  const [billable, setBillable] = useState(true);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number.parseFloat(amount);
    if (!label.trim() || !Number.isFinite(value) || value <= 0) return;
    await addExpense({
      jobId,
      label: label.trim(),
      amount: Math.round(value * 100) / 100,
      date: date || defaultDate,
      category,
      billable,
    });
    setLabel("");
    setAmount("");
    setCategory("materials");
    setBillable(true);
  };

  return (
    <form
      onSubmit={submit}
      className="mt-4 space-y-3 rounded-3xl bg-accent/50 p-5"
    >
      <h4 className="font-display text-sm font-bold tracking-wide">
        Add expense
      </h4>

      <input
        className={fieldClass}
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        placeholder="Paper stock"
        aria-label="Expense label"
        required
      />

      <div className="grid grid-cols-2 gap-3">
        <input
          className={fieldClass}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          inputMode="decimal"
          placeholder="48.00"
          aria-label="Amount"
          required
        />
        <input
          type="date"
          className={fieldClass}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          aria-label="Date"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {expenseCategories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className={cn(
              "rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors",
              category === c
                ? "bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:bg-secondary",
            )}
          >
            {categoryLabels[c]}
          </button>
        ))}
      </div>

      <label className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
        <input
          type="checkbox"
          checked={billable}
          onChange={(e) => setBillable(e.target.checked)}
          className="h-4 w-4 rounded-md accent-primary"
        />
        Rebill this to the client
      </label>

      <button
        type="submit"
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground craft-shadow transition-transform hover:-translate-y-0.5"
      >
        <Plus className="h-4 w-4" /> Add expense
      </button>
    </form>
  );
}
