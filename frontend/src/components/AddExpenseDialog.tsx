import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Pencil, Plus } from "lucide-react";
import { DialogLoader } from "@/components/DialogLoader";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useTasks } from "@/context/tasks-context";
import { useClients } from "@/context/clients-context";
import { type Expense, type ExpenseCategory } from "@/data/expenses";
import { fetchExpenseCategories, type ApiExpenseCategory } from "@/lib/api";
import { cachedQueryOptions, queryKeys } from "@/lib/query-cache";

const fieldClass =
  "w-full rounded-2xl border-none bg-secondary px-4 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/40";

function getToday() {
  const date = new Date();
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

export function AddExpenseDialog({
  expense,
  taskTitle,
  trigger,
  onSaved,
}: {
  expense?: Expense;
  taskTitle?: string;
  trigger?: React.ReactNode;
  onSaved?: () => void;
}) {
  const { clients } = useClients();
  const { tasks, addExpense, updateExpense } = useTasks();
  const categoriesQuery = useQuery(
    cachedQueryOptions("statuses", {
      queryKey: queryKeys.statuses("expense-categories"),
      queryFn: fetchExpenseCategories,
    }),
  );
  const categories = (categoriesQuery.data || []) as ApiExpenseCategory[];
  const [open, setOpen] = useState(false);
  const [clientId, setClientId] = useState("");
  const [taskId, setTaskId] = useState("");
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(getToday);
  const [category, setCategory] = useState<ExpenseCategory>("");
  const [status, setStatus] = useState<"due" | "paid">("due");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setClientId(expense?.clientId || "");
    setTaskId(expense?.taskId || "");
    setLabel(expense?.label || "");
    setAmount(expense ? String(expense.amount) : "");
    setDate(expense?.date || getToday());
    setCategory(expense?.category || categories[0]?.name || "materials");
    setStatus(expense?.status || "due");
  }, [open, expense, tasks, categories]);

  const clientTasks = tasks.filter((item) => item.clientId === clientId);
  const task = tasks.find((item) => item.id === taskId);

  useEffect(() => {
    if (!expense && taskId && !clientTasks.some((item) => item.id === taskId)) {
      setTaskId("");
    }
  }, [clientId, clientTasks, expense, taskId]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const value = Number.parseFloat(amount);
    if (
      isSubmitting ||
      !clientId ||
      !label.trim() ||
      !Number.isFinite(value) ||
      value <= 0
    )
      return;
    const data = {
      label: label.trim(),
      amount: Math.round(value * 100) / 100,
      date,
      category,
      status,
    };
    setIsSubmitting(true);
    try {
      if (expense) {
        await updateExpense(expense.id, data);
      } else {
        await addExpense({ clientId, taskId: taskId || null, ...data });
      }
      onSaved?.();
      setOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
    >
      <DialogTrigger asChild>
        {trigger ||
          (expense ? (
            <button
              type="button"
              data-testid="expense-create-button"
              aria-label={`Edit ${expense.label}`}
              className="grid h-8 w-8 place-items-center rounded-full bg-secondary text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground craft-shadow transition-transform hover:-translate-y-0.5"
            >
              <Plus className="h-4 w-4" /> Add expense
            </button>
          ))}
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl border-none bg-card sm:max-w-lg">
        {isSubmitting && (
          <DialogLoader
            label={expense ? "Saving expense changes" : "Adding expense"}
          />
        )}

        <DialogHeader>
          <DialogTitle className="font-display tracking-wide">
            {expense ? "Edit expense" : "Add expense"}
          </DialogTitle>
          <DialogDescription>
            {expense
              ? `Update this expense for ${taskTitle || task?.title || "the client"}.`
              : "Record an expense for a client, with an optional task."}
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={submit}
          data-testid="expense-form"
          className="space-y-4"
        >
          <Field label="Client">
            <select
              disabled={!!expense}
              className={fieldClass}
              value={clientId}
              onChange={(event) => setClientId(event.target.value)}
              required
            >
              <option value="">Select a client</option>
              {clients.map((client) => (
                <option
                  key={client.id}
                  value={client.id}
                >
                  {client.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Task">
            <select
              disabled={!!expense}
              className={fieldClass}
              value={taskId}
              onChange={(event) => setTaskId(event.target.value)}
            >
              <option value="">No specific task</option>
              {clientTasks.map((item) => (
                <option
                  key={item.id}
                  value={item.id}
                >
                  #{item.number} · {item.title}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Label">
            <input
              className={fieldClass}
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              required
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Amount">
              <input
                type="number"
                min="0.01"
                step="0.01"
                className={fieldClass}
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                required
              />
            </Field>
            <Field label="Date">
              <input
                type="date"
                className={fieldClass}
                value={date}
                onChange={(event) => setDate(event.target.value)}
              />
            </Field>
          </div>
          <Field label="Category">
            <select
              className={fieldClass}
              value={category}
              onChange={(event) =>
                setCategory(event.target.value as ExpenseCategory)
              }
            >
              {categories.map((item) => (
                <option
                  key={item.id}
                  value={item.name}
                >
                  {formatCategory(item.name)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Payment status">
            <select
              className={fieldClass}
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as "due" | "paid")
              }
            >
              <option value="due">Due</option>
              <option value="paid">Paid</option>
            </select>
          </Field>
          <button
            type="submit"
            disabled={!clientId || isSubmitting}
            className="w-full rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground craft-shadow transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {expense ? "Save changes" : "Add expense"}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold text-muted-foreground">
        {label}
      </span>
      {children}
    </label>
  );
}

function formatCategory(category: string) {
  return category.replace(/\b\w/g, (letter) => letter.toUpperCase());
}
