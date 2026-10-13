import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CalendarCheck,
  CalendarClock,
  Archive,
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
import {
  formatHour,
  MINIMUM_TASK_DURATION_HOURS,
  type Task,
  type TaskPayment,
} from "@/data/tasks";
import { type Expense, type ExpenseCategory } from "@/data/expenses";
import { fetchExpenseCategories, type ApiExpenseCategory } from "@/lib/api";
import { cachedQueryOptions, queryKeys } from "@/lib/query-cache";
import { paintForIndex } from "@/data/themes";
import { useClients } from "@/context/clients-context";
import { useTasks } from "@/context/tasks-context";
import { useTheme } from "@/context/theme-context";
import { cn } from "@/lib/utils";
import { AddTaskDialog } from "./AddTaskDialog";

const fieldClass =
  "w-full rounded-2xl border-none bg-secondary px-4 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/40";

const money = (n: number) =>
  n.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export function TaskDetailSheet({
  task,
  onOpenChange,
  onTaskAdded,
}: {
  task: Task | null;
  onOpenChange: (open: boolean) => void;
  onTaskAdded?: () => void | Promise<void>;
}) {
  const { clients, paintIndex } = useClients();
  const { theme } = useTheme();
  const { archiveTask, removeTask, skipTaskOccurrence, expensesForTask, payments } = useTasks();
  const [deleteScope, setDeleteScope] = useState<"occurrence" | "following" | "all">("occurrence");
  const client = task ? clients.find((c) => c.id === task.clientId) : null;
  const paint = task ? paintForIndex(paintIndex(task.clientId), theme) : null;
  const taskRecordId = task ? task.seriesId || task.id : "";
  const rows = task
    ? expensesForTask(taskRecordId).filter(
        (expense) => !task.occurrenceDate || expense.taskOccurrenceDate === task.occurrenceDate,
      )
    : [];
  const paymentRows = task
    ? payments.filter(
        (payment) => payment.taskId === taskRecordId
          && (!task.occurrenceDate || payment.taskOccurrenceDate === task.occurrenceDate),
      )
    : [];
  const totals = task
    ? { spend: rows.reduce((total, expense) => total + expense.amount, 0) }
    : null;

  const day = task
    ? new Date(`${task.scheduledDate}T00:00:00`).toLocaleDateString(undefined, {
        weekday: "long",
        day: "numeric",
        month: "long",
      })
    : "";
  const dueDay = task
    ? new Date(`${task.dueDate}T00:00:00`).toLocaleDateString(undefined, {
        weekday: "long",
        day: "numeric",
        month: "long",
      })
    : "";

  const handleArchive = async () => {
    if (!task) return;

    await archiveTask(taskRecordId);
    onOpenChange(false);
  };

  return (
    <Sheet
      open={!!task}
      onOpenChange={onOpenChange}
    >
      <SheetContent
        side="right"
        className="w-full overflow-y-auto border-none bg-background p-0 sm:max-w-md"
      >
        {task && (
          <div className="p-6">
            <div
              className={cn(
                "group flex flex-col items-center rounded-t-[2rem] rounded-b-[3rem] px-6 py-6 craft-shadow",
              )}
              style={paint ?? undefined}
            >
              <GooglyEyes />
              <SheetHeader className="items-center space-y-1 p-0">
                <SheetTitle className="mt-3 font-display text-xl font-bold tracking-wide !text-inherit">
                  {client?.name ?? "Client"} · #{task.number}
                </SheetTitle>
              </SheetHeader>
              <p className="text-xs font-medium">{task.title}</p>

              {task.info && (
                <p className="mt-2 text-center text-xs">
                  {task.info}
                </p>
              )}
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <StatusPill
                  status={task.status}
                  className="bg-card/80"
                />

                {task.taskPriority && (
                  <span className="inline-flex items-center rounded-full bg-card/80 px-3 py-1 text-[11px] font-semibold tracking-wide text-foreground">
                    {task.taskPriority.name}
                  </span>
                )}
              </div>
              <AddTaskDialog
                task={task}
                onTaskAdded={onTaskAdded}
                trigger={
                  <button
                    type="button"
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-card/80 px-4 py-2 text-xs font-bold text-foreground transition-colors hover:bg-card"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit task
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
                  {task.hour === null
                    ? `${day} · Unassigned`
                    : `${day} · ${formatHour(task.hour)}–${formatHour(task.hour + Math.max(MINIMUM_TASK_DURATION_HOURS, task.duration))}`}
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
              taskId={taskRecordId}
              taskOccurrenceDate={task.occurrenceDate}
              clientId={task.clientId}
              defaultDate={task.scheduledDate}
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
              clientId={task.clientId}
              taskId={taskRecordId}
              taskOccurrenceDate={task.occurrenceDate}
              defaultDate={task.scheduledDate}
            />

            <section className="mt-4 rounded-3xl bg-card p-5 craft-shadow">
              <h4 className="font-display text-sm font-bold tracking-wide">
                Expenses
              </h4>

              {rows.length === 0 ? (
                <p className="mt-3 text-xs text-muted-foreground">
                  No expenses on this task yet.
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
                <div className="mt-4 text-center">
                  <Total
                    label="Spend"
                    value={totals.spend}
                    tint="bg-accent/50"
                  />
                </div>
              )}
            </section>

            <button
              type="button"
              onClick={() => void handleArchive()}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-card px-4 py-3 text-sm font-semibold text-muted-foreground craft-shadow hover:bg-accent"
            >
              <Archive className="h-4 w-4" />
              Archive task
            </button>

            {task.isRecurring && task.occurrenceDate && (
              <div className="mt-3 space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    void skipTaskOccurrence(task.id).then(() => onOpenChange(false));
                  }}
                  className="w-full rounded-full bg-secondary px-4 py-2.5 text-sm font-semibold text-foreground"
                >
                  Skip this occurrence
                </button>

                <div className="flex gap-2">
                <select
                  aria-label="Delete recurring task scope"
                  className={fieldClass}
                  value={deleteScope}
                  onChange={(event) =>
                    setDeleteScope(event.target.value as typeof deleteScope)
                  }
                >
                  <option value="occurrence">This occurrence</option>
                  <option value="following">This and following</option>
                  <option value="all">All occurrences</option>
                </select>

                <button
                  type="button"
                  aria-label="Delete recurring task"
                  onClick={() => {
                    void removeTask(task.id, deleteScope).then(() => onOpenChange(false));
                  }}
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-rose/45 text-foreground"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                </div>
              </div>
            )}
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
  const { updateExpense, removeExpense } = useTasks();

  return (
    <li className="rounded-2xl bg-secondary/70 px-3.5 py-3">
      <div className="flex items-start justify-between gap-3">
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">
            {expense.label}
          </span>
          <span className="block text-[11px] text-muted-foreground">
            {formatCategory(expense.category)} · {expense.date}
          </span>
        </span>
        <span className="shrink-0 text-right">
          <span className="block font-display text-sm font-bold">
            ${money(expense.amount)}
          </span>
        </span>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-pressed={expense.status === "paid"}
          onClick={() =>
            updateExpense(expense.id, {
              status: expense.status === "paid" ? "due" : "paid",
            })
          }
          className={cn(
            "rounded-full px-3 py-1 text-[10px] font-semibold transition-colors",
            expense.status === "paid" ? "bg-sage/55" : "bg-rose/45",
          )}
        >
          {expense.status === "paid" ? "Paid" : "Due"}
        </button>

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

function PaymentRow({ payment }: { payment: TaskPayment }) {
  const { updatePayment, removePayment } = useTasks();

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
  taskId,
  taskOccurrenceDate,
  clientId,
  defaultDate,
}: {
  taskId: string;
  taskOccurrenceDate?: string | null;
  clientId: string;
  defaultDate: string;
}) {
  const { addPayment } = useTasks();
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
      taskId,
      taskOccurrenceDate,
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
  clientId,
  taskId,
  taskOccurrenceDate,
  defaultDate,
}: {
  clientId: string;
  taskId: string;
  taskOccurrenceDate?: string | null;
  defaultDate: string;
}) {
  const { addExpense } = useTasks();
  const categoriesQuery = useQuery(
    cachedQueryOptions("statuses", {
      queryKey: queryKeys.statuses("expense-categories"),
      queryFn: fetchExpenseCategories,
    }),
  );
  const categories = (categoriesQuery.data || []) as ApiExpenseCategory[];
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(defaultDate);
  const [category, setCategory] = useState<ExpenseCategory>("materials");

  useEffect(() => {
    if (categories.length && !categories.some((item) => item.name === category)) {
      setCategory(categories[0].name);
    }
  }, [categories, category]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number.parseFloat(amount);
    if (!label.trim() || !Number.isFinite(value) || value <= 0) return;
    await addExpense({
      clientId,
      taskId,
      taskOccurrenceDate,
      label: label.trim(),
      amount: Math.round(value * 100) / 100,
      date: date || defaultDate,
      category,
      status: "due",
    });
    setLabel("");
    setAmount("");
    setCategory(categories[0]?.name || "materials");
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
        {categories.map((categoryItem) => (
          <button
            key={categoryItem.id}
            type="button"
            onClick={() => setCategory(categoryItem.name)}
            className={cn(
              "rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors",
              category === categoryItem.name
                ? "bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:bg-secondary",
            )}
          >
            {formatCategory(categoryItem.name)}
          </button>
        ))}
      </div>


      <button
        type="submit"
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground craft-shadow transition-transform hover:-translate-y-0.5"
      >
        <Plus className="h-4 w-4" /> Add expense
      </button>
    </form>
  );
}

function formatCategory(category: string) {
  return category.replace(/\b\w/g, (letter) => letter.toUpperCase());
}
