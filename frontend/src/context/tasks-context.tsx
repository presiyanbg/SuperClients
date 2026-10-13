import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  type Task,
  type TaskPayment,
  type TaskPriority,
  type TaskStatus,
} from "@/data/tasks";
import {
  totalsForTask,
  type Expense,
  type TaskExpenseTotals,
} from "@/data/expenses";
import {
  fetchTasks,
  fetchExpenses,
  fetchPayments,
  createExpense,
  updateExpenseApi,
  deleteExpenseApi,
  patchTaskScheduleApi,
  createTask,
  updateTaskOccurrenceApi,
  deleteTaskOccurrenceApi,
  createPayment,
  updatePaymentApi,
  deletePaymentApi,
  archiveRecords,
} from "@/lib/api";
import {
  cachedQueryOptions,
  invalidateDeletedResourceQueries,
  invalidateTaskQueries,
  invalidateStatisticsQueries,
  queryKeys,
} from "@/lib/query-cache";
import { toast } from "sonner";

type ApiTask = {
  id: string;
  clientId?: string;
  client_id?: string;
  number?: number;
  title?: string;
  info?: string;
  status?: TaskStatus;
  scheduledDate?: string;
  scheduled_date?: string;
  date?: string;
  dueDate?: string;
  due_date?: string;
  hour?: number | string | null;
  duration?: number;
  taskPriorityId?: string | null;
  task_priority_id?: string | null;
  taskPriority?: TaskPriority | null;
  overworkWarning?: boolean;
  seriesId?: string;
  occurrenceDate?: string | null;
  isRecurring?: boolean;
  recurrenceFrequency?: Task["recurrenceFrequency"];
  recurrenceInterval?: number | null;
  recurrenceWeekdays?: number[] | null;
  recurrenceEndsOn?: string | null;
  recurrenceCount?: number | null;
};

type ApiExpense = {
  id: string;
  clientId?: string;
  client_id?: string;
  taskId?: string | null;
  task_id?: string | null;
  taskOccurrenceDate?: string | null;
  task_occurrence_date?: string | null;
  label?: string;
  amount?: number | string;
  date?: string;
  category?: Expense["category"];
  status?: "due" | "paid";
};

type ApiPayment = {
  id: string;
  clientId?: string;
  client_id?: string;
  taskId?: string | null;
  task_id?: string | null;
  taskOccurrenceDate?: string | null;
  task_occurrence_date?: string | null;
  label?: string;
  amount?: number | string;
  date?: string;
  status?: "due" | "paid";
  isRecurring?: boolean;
  recurrenceFrequency?: "weekly" | "biweekly" | "monthly" | null;
  recurrenceEndsAt?: string | null;
  recurringPaymentId?: string | null;
};

type TasksContextValue = {
  tasks: Task[];
  expenses: Expense[];
  payments: TaskPayment[];
  loading: boolean;
  moveTask: (
    taskId: string,
    date: string,
    hour: number,
    fromUnassigned?: boolean,
  ) => Promise<void>;
  resizeTask: (
    taskId: string,
    date: string,
    hour: number,
    duration: number,
  ) => Promise<void>;
  addTask: (
    task: Omit<Task, "id" | "number">,
  ) => Promise<void>;
  addRecurringTask: (
    task: Omit<Task, "id" | "number"> & {
      recurrenceFrequency: "daily" | "weekly" | "monthly" | "yearly";
      recurrenceWeekdays?: number[] | null;
      recurrenceEndsOn?: string | null;
      recurrenceCount?: number | null;
    },
  ) => Promise<void>;
  updateTask: (task: Task, scope?: "occurrence" | "following" | "all") => Promise<void>;
  removeTask: (id: string, scope?: "occurrence" | "following" | "all") => Promise<void>;
  skipTaskOccurrence: (id: string) => Promise<void>;
  archiveTask: (id: string) => Promise<void>;

  expensesForTask: (taskId: string) => Expense[];
  totalsForTaskId: (taskId: string) => TaskExpenseTotals;
  tasksForClient: (clientId: string) => Task[];
  addExpense: (expense: Omit<Expense, "id">) => Promise<void>;
  updateExpense: (
    id: string,
    patch: Partial<Omit<Expense, "id" | "taskId">>,
  ) => Promise<void>;
  removeExpense: (id: string) => Promise<void>;
  addPayment: (payment: Omit<TaskPayment, "id">) => Promise<void>;
  updatePayment: (
    id: string,
    patch: Partial<Omit<TaskPayment, "id" | "clientId" | "taskId">>,
  ) => Promise<void>;
  removePayment: (id: string) => Promise<void>;
  refreshData: () => Promise<void>;
};

const TasksContext = createContext<TasksContextValue | null>(null);

function normalizeTask(j: ApiTask): Task {
  return {
    id: j.id,
    clientId: j.clientId || j.client_id || "",
    number: j.number || 1,
    title: j.title || "Untitled Task",
    info: j.info || "",
    status: j.status || "not_started",
    scheduledDate:
      j.scheduledDate || j.scheduled_date || j.date || "2026-08-03",
    dueDate:
      j.dueDate ||
      j.due_date ||
      j.scheduledDate ||
      j.scheduled_date ||
      j.date ||
      "2026-08-03",
    hour: j.hour == null ? null : Number(j.hour),
    duration: j.duration ?? 1,
    taskPriorityId: j.taskPriorityId || j.task_priority_id || null,
    taskPriority: j.taskPriority || null,
    overworkWarning: j.overworkWarning,
    seriesId: j.seriesId,
    occurrenceDate: j.occurrenceDate,
    isRecurring: j.isRecurring,
    recurrenceFrequency: j.recurrenceFrequency,
    recurrenceInterval: j.recurrenceInterval,
    recurrenceWeekdays: j.recurrenceWeekdays,
    recurrenceEndsOn: j.recurrenceEndsOn,
    recurrenceCount: j.recurrenceCount,
  };
}

function showOverworkWarning(task: ApiTask | undefined) {
  if (task?.overworkWarning) {
    toast.warning("This day is now over your daily work-hours limit.");
  }
}

function normalizeExpense(e: ApiExpense): Expense {
  return {
    id: e.id,
    clientId: e.clientId || e.client_id || "",
    taskId: e.taskId ?? e.task_id ?? null,
    taskOccurrenceDate: e.taskOccurrenceDate ?? e.task_occurrence_date ?? null,
    label: e.label || "Expense",
    amount:
      typeof e.amount === "number"
        ? e.amount
        : parseFloat(String(e.amount)) || 0,
    date: e.date || "2026-08-03",
    category: e.category || "materials",
    status: e.status || "due",
  };
}

function normalizePayment(p: ApiPayment): TaskPayment {
  return {
    id: p.id,
    clientId: p.clientId || p.client_id || "",
    taskId: p.taskId ?? p.task_id ?? null,
    taskOccurrenceDate: p.taskOccurrenceDate ?? p.task_occurrence_date ?? null,
    label: p.label || "Payment",
    amount:
      typeof p.amount === "number"
        ? p.amount
        : parseFloat(String(p.amount)) || 0,
    date: p.date || "",
    status: p.status || "due",
    paid: p.status === "paid",
    isRecurring: p.isRecurring,
    recurrenceFrequency: p.recurrenceFrequency,
    recurrenceEndsAt: p.recurrenceEndsAt,
    recurringPaymentId: p.recurringPaymentId,
  };
}

export function TasksProvider({
  children,
  enabled = true,
}: {
  children: ReactNode;
  enabled?: boolean;
}) {
  const queryClient = useQueryClient();
  const shouldLoadTasks =
    typeof window === "undefined" ||
    !["/tasks", "/calendar"].includes(window.location.pathname);
  const shouldLoadFinanceData =
    typeof window === "undefined" ||
    !["/dashboard", "/finances"].includes(window.location.pathname);
  const tasksQuery = useQuery(
    cachedQueryOptions("tasks", {
      queryKey: queryKeys.tasks.all,
      queryFn: fetchTasks,
      enabled: enabled && shouldLoadTasks,
    }),
  );
  const expensesQuery = useQuery(
    cachedQueryOptions("finance", {
      queryKey: queryKeys.expenses,
      queryFn: fetchExpenses,
      enabled: enabled && shouldLoadFinanceData,
    }),
  );
  const paymentsQuery = useQuery(
    cachedQueryOptions("finance", {
      queryKey: queryKeys.payments,
      queryFn: fetchPayments,
      enabled: enabled && shouldLoadFinanceData,
    }),
  );
  const tasks: Task[] = useMemo(
    () => (tasksQuery.data || []).map(normalizeTask),
    [tasksQuery.data],
  );
  const expenses: Expense[] = useMemo(
    () => (expensesQuery.data || []).map(normalizeExpense),
    [expensesQuery.data],
  );
  const payments: TaskPayment[] = useMemo(
    () => (paymentsQuery.data || []).map(normalizePayment),
    [paymentsQuery.data],
  );
  const loading =
    (enabled &&
      shouldLoadTasks &&
      tasksQuery.isPending &&
      tasksQuery.data === undefined) ||
    (enabled &&
      shouldLoadFinanceData &&
      expensesQuery.isPending &&
      expensesQuery.data === undefined) ||
    (enabled &&
      shouldLoadFinanceData &&
      paymentsQuery.isPending &&
      paymentsQuery.data === undefined);

  const updateTasks = (updater: (current: Task[]) => Task[]) => {
    queryClient.setQueryData<Task[]>(queryKeys.tasks.all, (current = []) =>
      updater(current.map(normalizeTask)),
    );
  };
  const updateExpenses = (updater: (current: Expense[]) => Expense[]) => {
    queryClient.setQueryData<Expense[]>(queryKeys.expenses, (current = []) =>
      updater(current.map(normalizeExpense)),
    );
  };
  const updatePayments = (updater: (current: TaskPayment[]) => TaskPayment[]) => {
    queryClient.setQueryData<TaskPayment[]>(queryKeys.payments, (current = []) =>
      updater(current.map(normalizePayment)),
    );
  };

  const refreshData = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.expenses }),
      queryClient.invalidateQueries({ queryKey: queryKeys.payments }),
    ]);
  };

  const addExpense = async (expenseData: Omit<Expense, "id">) => {
    const created = await createExpense({
      client_id: expenseData.clientId,
      task_id: expenseData.taskId,
      task_occurrence_date: expenseData.taskOccurrenceDate,
      label: expenseData.label,
      amount: expenseData.amount,
      date: expenseData.date,
      category: expenseData.category,
      status: expenseData.status,
    });
    if (created?.id) {
      const normalized = normalizeExpense({ ...created, ...expenseData });
      updateExpenses((prev) => [...prev, normalized]);
    }
    await queryClient.invalidateQueries({ queryKey: queryKeys.expenses });
    await queryClient.invalidateQueries({ queryKey: queryKeys.clients(false) });
    await invalidateStatisticsQueries(queryClient);
  };

  const updateExpense = async (
    id: string,
    patch: Partial<Omit<Expense, "id" | "taskId">>,
  ) => {
    updateExpenses((prev) =>
      prev.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    );
    try {
      await updateExpenseApi(id, {
        label: patch.label,
        amount: patch.amount,
        date: patch.date,
        category: patch.category,
        status: patch.status,
      });
      await queryClient.invalidateQueries({ queryKey: queryKeys.expenses });
      await queryClient.invalidateQueries({ queryKey: queryKeys.clients(false) });
      await invalidateStatisticsQueries(queryClient);
    } catch {
      // Ignore API error for optimistic update
    }
  };

  const removeExpense = async (id: string) => {
    updateExpenses((prev) => prev.filter((e) => e.id !== id));
    try {
      await deleteExpenseApi(id);
      await invalidateDeletedResourceQueries(queryClient, [
        queryKeys.expenses,
        queryKeys.clients(false),
        ["finance"],
        ["statistics"],
      ]);
    } catch {
      // Ignore API error
    }
  };

  const archiveTask = async (id: string) => {
    await archiveRecords("task", [id]);
    updateTasks((current) => current.filter((task) => task.id !== id));
    await invalidateDeletedResourceQueries(queryClient, [
      ["archive"],
      ["tasks"],
      ["clients"],
      ["finance"],
      ["statistics"],
      queryKeys.balance,
    ]);
  };

  const addPayment = async (paymentData: Omit<TaskPayment, "id">) => {
    const created = await createPayment({
      client_id: paymentData.clientId,
      task_id: paymentData.taskId,
      task_occurrence_date: paymentData.taskOccurrenceDate,
      label: paymentData.label,
      amount: paymentData.amount,
      date: paymentData.date,
      status: paymentData.paid ? "paid" : "due",
      is_recurring: paymentData.isRecurring,
      recurrence_frequency: paymentData.recurrenceFrequency,
      recurrence_ends_at: paymentData.recurrenceEndsAt,
      recurring_payment_id: paymentData.recurringPaymentId,
    });
    if (created?.id)
      updatePayments((prev) => [
        ...prev,
        normalizePayment({ ...created, ...paymentData }),
      ]);
    await queryClient.invalidateQueries({ queryKey: queryKeys.payments });
    await queryClient.invalidateQueries({ queryKey: queryKeys.clients(false) });
    await invalidateStatisticsQueries(queryClient);
  };

  const removePayment = async (id: string) => {
    updatePayments((prev) => prev.filter((payment) => payment.id !== id));
    try {
      await deletePaymentApi(id);
      await invalidateDeletedResourceQueries(queryClient, [
        queryKeys.payments,
        queryKeys.clients(false),
        ["finance"],
        ["statistics"],
      ]);
    } catch {
      // Ignore API error for optimistic update
    }
  };

  const updatePayment = async (
    id: string,
    patch: Partial<Omit<TaskPayment, "id" | "clientId" | "taskId">>,
  ) => {
    updatePayments((prev) =>
      prev.map((payment) =>
        payment.id === id ? { ...payment, ...patch } : payment,
      ),
    );
    try {
      await updatePaymentApi(id, {
        ...patch,
        ...(patch.paid === undefined
          ? {}
          : { status: patch.paid ? "paid" : "due" }),
        is_recurring: patch.isRecurring,
        recurrence_frequency: patch.recurrenceFrequency,
        recurrence_ends_at: patch.recurrenceEndsAt,
      });
      await queryClient.invalidateQueries({ queryKey: queryKeys.payments });
      await queryClient.invalidateQueries({ queryKey: queryKeys.clients(false) });
      await invalidateStatisticsQueries(queryClient);
    } catch {
      // Ignore API error for optimistic update
    }
  };

  const moveTask = async (
    taskId: string,
    date: string,
    hour: number,
    fromUnassigned = false,
  ) => {
    const previous = tasks.find((task) => task.id === taskId);
    updateTasks((prev) =>
      prev.map((j) =>
        j.id === taskId
          ? {
              ...j,
              scheduledDate: date,
              hour,
              status:
                fromUnassigned && j.status === "not_started"
                  ? "in_progress"
                  : j.status,
            }
          : j,
      ),
    );
    try {
      const updated = await patchTaskScheduleApi(
        taskId,
        date,
        hour,
        undefined,
        fromUnassigned,
      );
      showOverworkWarning(updated);
    } catch {
      if (previous) {
        updateTasks((prev) =>
          prev.map((task) => (task.id === taskId ? previous : task)),
        );
      }
      throw new Error("Unable to move task.");
    }
    await invalidateTaskQueries(queryClient);
    await invalidateStatisticsQueries(queryClient);
  };

  const resizeTask = async (
    taskId: string,
    date: string,
    hour: number,
    duration: number,
  ) => {
    const previous = tasks.find((task) => task.id === taskId);
    updateTasks((prev) =>
      prev.map((task) =>
        task.id === taskId
          ? { ...task, scheduledDate: date, hour, duration }
          : task,
      ),
    );
    try {
      const updated = await patchTaskScheduleApi(taskId, date, hour, duration);
      showOverworkWarning(updated);
    } catch {
      if (previous) {
        updateTasks((prev) =>
          prev.map((task) => (task.id === taskId ? previous : task)),
        );
      }
      throw new Error("Unable to resize task.");
    }
    await invalidateTaskQueries(queryClient);
    await invalidateStatisticsQueries(queryClient);
  };

  const addTask = async (
    taskData: Omit<Task, "id" | "number">,
  ) => {
    const created = await createTask({
      client_id: taskData.clientId,
      title: taskData.title,
      info: taskData.info,
      status: taskData.status as "not_started" | "in_progress" | "done",
      task_priority_id: taskData.taskPriorityId || undefined,
      scheduled_date: taskData.scheduledDate,
      due_date: taskData.dueDate,
      hour: taskData.hour,
      duration: taskData.duration,
    });
    if (created?.id)
      updateTasks((prev) => [...prev, normalizeTask({ ...created, ...taskData })]);
    showOverworkWarning(created);
    await invalidateTaskQueries(queryClient);
    await invalidateStatisticsQueries(queryClient);
  };

  const addRecurringTask = async (
    taskData: Omit<Task, "id" | "number"> & {
      recurrenceFrequency: "daily" | "weekly" | "monthly" | "yearly";
      recurrenceWeekdays?: number[] | null;
      recurrenceEndsOn?: string | null;
      recurrenceCount?: number | null;
    },
  ) => {
    const created = await createTask({
      client_id: taskData.clientId,
      title: taskData.title,
      info: taskData.info,
      status: taskData.status as "not_started" | "in_progress" | "done",
      task_priority_id: taskData.taskPriorityId || undefined,
      scheduled_date: taskData.scheduledDate,
      due_date: taskData.dueDate,
      hour: taskData.hour,
      duration: taskData.duration,
      recurrence_frequency: taskData.recurrenceFrequency,
      recurrence_interval: 1,
      recurrence_weekdays: taskData.recurrenceWeekdays,
      recurrence_ends_on: taskData.recurrenceEndsOn,
      recurrence_count: taskData.recurrenceCount,
    });
    if (created?.id)
      updateTasks((prev) => [...prev, normalizeTask(created)]);
    showOverworkWarning(created);
    await invalidateTaskQueries(queryClient);
    await invalidateStatisticsQueries(queryClient);
  };

  const updateTask = async (
    taskData: Task,
    scope: "occurrence" | "following" | "all" = "occurrence",
  ) => {
    const includeRecurrence = !taskData.occurrenceDate || scope !== "occurrence";
    const updated = await updateTaskOccurrenceApi(taskData.id, {
      scope,
      client_id: taskData.clientId,
      number: taskData.number,
      title: taskData.title,
      info: taskData.info,
      status: taskData.status as "not_started" | "in_progress" | "done",
      task_priority_id: taskData.taskPriorityId || undefined,
      scheduled_date: taskData.scheduledDate,
      due_date: taskData.dueDate,
      hour: taskData.hour,
      duration: taskData.duration,
      ...(includeRecurrence
        ? {
            recurrence_frequency: taskData.recurrenceFrequency,
            recurrence_interval: taskData.recurrenceInterval,
            recurrence_weekdays: taskData.recurrenceWeekdays,
            recurrence_ends_on: taskData.recurrenceEndsOn,
            recurrence_count: taskData.recurrenceCount,
          }
        : {}),
    });
    if (updated?.id)
      updateTasks((prev) =>
        prev.map((task) =>
          task.id === taskData.id
            ? normalizeTask({ ...updated, ...taskData })
            : task,
        ),
      );
    showOverworkWarning(updated);
    await invalidateTaskQueries(queryClient);
  };

  const removeTask = async (
    id: string,
    scope: "occurrence" | "following" | "all" = "occurrence",
  ) => {
    updateTasks((prev) => prev.filter((task) => task.id !== id));
    try {
      await deleteTaskOccurrenceApi(id, scope);
      await invalidateTaskQueries(queryClient);
      await invalidateStatisticsQueries(queryClient);
      await invalidateDeletedResourceQueries(queryClient, [
        queryKeys.expenses,
        queryKeys.payments,
        ["finance"],
        ["statistics"],
      ]);
    } catch {
      await refreshData();
    }
  };

  const skipTaskOccurrence = async (id: string) => {
    updateTasks((prev) => prev.filter((task) => task.id !== id));
    try {
      await updateTaskOccurrenceApi(id, {
        scope: "occurrence",
        is_skipped: true,
      });
      await invalidateTaskQueries(queryClient);
      await invalidateStatisticsQueries(queryClient);
    } catch {
      await refreshData();
    }
  };

  const value = useMemo<TasksContextValue>(
    () => ({
      tasks,
      expenses,
      payments,
      loading,
      moveTask,
      resizeTask,
      addTask,
      addRecurringTask,
      updateTask,
      removeTask,
      skipTaskOccurrence,
      archiveTask,
      expensesForTask: (taskId) => expenses.filter((e) => e.taskId === taskId),
      totalsForTaskId: (taskId) => totalsForTask(expenses, taskId),
      tasksForClient: (clientId) => tasks.filter((j) => j.clientId === clientId),
      addExpense,
      updateExpense,
      removeExpense,
      addPayment,
      updatePayment,
      removePayment,
      refreshData,
    }),
    [tasks, expenses, payments, loading],
  );

  return <TasksContext.Provider value={value}>{children}</TasksContext.Provider>;
}

export function useTasks() {
  const ctx = useContext(TasksContext);
  if (!ctx) throw new Error("useTasks must be used inside TasksProvider");
  return ctx;
}
