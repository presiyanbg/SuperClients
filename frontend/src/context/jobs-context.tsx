import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  type Job,
  type JobPayment,
  type JobPriority,
  type JobStatus,
} from "@/data/jobs";
import {
  totalsForJob,
  type Expense,
  type JobExpenseTotals,
} from "@/data/expenses";
import {
  fetchJobs,
  fetchExpenses,
  fetchPayments,
  createExpense,
  updateExpenseApi,
  deleteExpenseApi,
  patchJobScheduleApi,
  createJob,
  createJobGroup,
  updateJobApi,
  deleteJobApi,
  createPayment,
  updatePaymentApi,
  deletePaymentApi,
} from "@/lib/api";
import {
  cachedQueryOptions,
  invalidateDeletedResourceQueries,
  invalidateJobQueries,
  invalidateStatisticsQueries,
  queryKeys,
} from "@/lib/query-cache";
import { toast } from "sonner";

type ApiJob = {
  id: string;
  clientId?: string;
  client_id?: string;
  number?: number;
  title?: string;
  info?: string;
  status?: JobStatus;
  scheduledDate?: string;
  scheduled_date?: string;
  date?: string;
  dueDate?: string;
  due_date?: string;
  hour?: number | string | null;
  duration?: number;
  jobGroupId?: string | null;
  job_group_id?: string | null;
  jobGroup?: Job["jobGroup"];
  jobPriorityId?: string | null;
  job_priority_id?: string | null;
  jobPriority?: JobPriority | null;
  overworkWarning?: boolean;
};

type ApiExpense = {
  id: string;
  clientId?: string;
  client_id?: string;
  jobId?: string | null;
  job_id?: string | null;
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
  jobId?: string | null;
  job_id?: string | null;
  label?: string;
  amount?: number | string;
  date?: string;
  status?: "due" | "paid";
};

type JobsContextValue = {
  jobs: Job[];
  expenses: Expense[];
  payments: JobPayment[];
  loading: boolean;
  moveJob: (
    jobId: string,
    date: string,
    hour: number,
    fromUnassigned?: boolean,
  ) => Promise<void>;
  resizeJob: (
    jobId: string,
    date: string,
    hour: number,
    duration: number,
  ) => Promise<void>;
  addJob: (
    job: Omit<Job, "id" | "number"> & { number: number },
  ) => Promise<void>;
  addJobGroup: (
    job: Omit<Job, "id" | "number"> & {
      quantity: number;
      distributeDueDates?: boolean;
    },
  ) => Promise<void>;
  updateJob: (job: Job) => Promise<void>;
  removeJob: (id: string) => Promise<void>;

  expensesForJob: (jobId: string) => Expense[];
  totalsForJobId: (jobId: string) => JobExpenseTotals;
  jobsForClient: (clientId: string) => Job[];
  addExpense: (expense: Omit<Expense, "id">) => Promise<void>;
  updateExpense: (
    id: string,
    patch: Partial<Omit<Expense, "id" | "jobId">>,
  ) => Promise<void>;
  removeExpense: (id: string) => Promise<void>;
  addPayment: (payment: Omit<JobPayment, "id">) => Promise<void>;
  updatePayment: (
    id: string,
    patch: Partial<Omit<JobPayment, "id" | "clientId" | "jobId">>,
  ) => Promise<void>;
  removePayment: (id: string) => Promise<void>;
  refreshData: () => Promise<void>;
};

const JobsContext = createContext<JobsContextValue | null>(null);

function normalizeJob(j: ApiJob): Job {
  return {
    id: j.id,
    clientId: j.clientId || j.client_id || "",
    number: j.number || 1,
    title: j.title || "Untitled Job",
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
    jobGroupId: j.jobGroupId || j.job_group_id || null,
    jobGroup: j.jobGroup || null,
    jobPriorityId: j.jobPriorityId || j.job_priority_id || null,
    jobPriority: j.jobPriority || null,
    overworkWarning: j.overworkWarning,
  };
}

function showOverworkWarning(job: ApiJob | undefined) {
  if (job?.overworkWarning) {
    toast.warning("This day is now over your daily work-hours limit.");
  }
}

function normalizeExpense(e: ApiExpense): Expense {
  return {
    id: e.id,
    clientId: e.clientId || e.client_id || "",
    jobId: e.jobId ?? e.job_id ?? null,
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

function normalizePayment(p: ApiPayment): JobPayment {
  return {
    id: p.id,
    clientId: p.clientId || p.client_id || "",
    jobId: p.jobId ?? p.job_id ?? null,
    label: p.label || "Payment",
    amount:
      typeof p.amount === "number"
        ? p.amount
        : parseFloat(String(p.amount)) || 0,
    date: p.date || "",
    status: p.status || "due",
    paid: p.status === "paid",
  };
}

export function JobsProvider({
  children,
  enabled = true,
}: {
  children: ReactNode;
  enabled?: boolean;
}) {
  const queryClient = useQueryClient();
  const shouldLoadJobs =
    typeof window === "undefined" ||
    !["/jobs", "/calendar"].includes(window.location.pathname);
  const shouldLoadFinanceData =
    typeof window === "undefined" ||
    !["/dashboard", "/finances"].includes(window.location.pathname);
  const jobsQuery = useQuery(
    cachedQueryOptions("jobs", {
      queryKey: queryKeys.jobs.all,
      queryFn: fetchJobs,
      enabled: enabled && shouldLoadJobs,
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
  const jobs: Job[] = useMemo(
    () => (jobsQuery.data || []).map(normalizeJob),
    [jobsQuery.data],
  );
  const expenses: Expense[] = useMemo(
    () => (expensesQuery.data || []).map(normalizeExpense),
    [expensesQuery.data],
  );
  const payments: JobPayment[] = useMemo(
    () => (paymentsQuery.data || []).map(normalizePayment),
    [paymentsQuery.data],
  );
  const loading =
    (enabled &&
      shouldLoadJobs &&
      jobsQuery.isPending &&
      jobsQuery.data === undefined) ||
    (enabled &&
      shouldLoadFinanceData &&
      expensesQuery.isPending &&
      expensesQuery.data === undefined) ||
    (enabled &&
      shouldLoadFinanceData &&
      paymentsQuery.isPending &&
      paymentsQuery.data === undefined);

  const updateJobs = (updater: (current: Job[]) => Job[]) => {
    queryClient.setQueryData<Job[]>(queryKeys.jobs.all, (current = []) =>
      updater(current.map(normalizeJob)),
    );
  };
  const updateExpenses = (updater: (current: Expense[]) => Expense[]) => {
    queryClient.setQueryData<Expense[]>(queryKeys.expenses, (current = []) =>
      updater(current.map(normalizeExpense)),
    );
  };
  const updatePayments = (updater: (current: JobPayment[]) => JobPayment[]) => {
    queryClient.setQueryData<JobPayment[]>(queryKeys.payments, (current = []) =>
      updater(current.map(normalizePayment)),
    );
  };

  const refreshData = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.jobs.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.expenses }),
      queryClient.invalidateQueries({ queryKey: queryKeys.payments }),
    ]);
  };

  const addExpense = async (expenseData: Omit<Expense, "id">) => {
    const created = await createExpense({
      client_id: expenseData.clientId,
      job_id: expenseData.jobId,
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
    await invalidateStatisticsQueries(queryClient);
  };

  const updateExpense = async (
    id: string,
    patch: Partial<Omit<Expense, "id" | "jobId">>,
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
        ["finance"],
        ["statistics"],
      ]);
    } catch {
      // Ignore API error
    }
  };

  const addPayment = async (paymentData: Omit<JobPayment, "id">) => {
    const created = await createPayment({
      client_id: paymentData.clientId,
      job_id: paymentData.jobId,
      label: paymentData.label,
      amount: paymentData.amount,
      date: paymentData.date,
      status: paymentData.paid ? "paid" : "due",
    });
    if (created?.id)
      updatePayments((prev) => [
        ...prev,
        normalizePayment({ ...created, ...paymentData }),
      ]);
    await queryClient.invalidateQueries({ queryKey: queryKeys.payments });
    await invalidateStatisticsQueries(queryClient);
  };

  const removePayment = async (id: string) => {
    updatePayments((prev) => prev.filter((payment) => payment.id !== id));
    try {
      await deletePaymentApi(id);
      await invalidateDeletedResourceQueries(queryClient, [
        queryKeys.payments,
        ["finance"],
        ["statistics"],
      ]);
    } catch {
      // Ignore API error for optimistic update
    }
  };

  const updatePayment = async (
    id: string,
    patch: Partial<Omit<JobPayment, "id" | "clientId" | "jobId">>,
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
      });
      await queryClient.invalidateQueries({ queryKey: queryKeys.payments });
      await invalidateStatisticsQueries(queryClient);
    } catch {
      // Ignore API error for optimistic update
    }
  };

  const moveJob = async (
    jobId: string,
    date: string,
    hour: number,
    fromUnassigned = false,
  ) => {
    const previous = jobs.find((job) => job.id === jobId);
    updateJobs((prev) =>
      prev.map((j) =>
        j.id === jobId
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
      const updated = await patchJobScheduleApi(
        jobId,
        date,
        hour,
        undefined,
        fromUnassigned,
      );
      showOverworkWarning(updated);
    } catch {
      if (previous) {
        updateJobs((prev) =>
          prev.map((job) => (job.id === jobId ? previous : job)),
        );
      }
      throw new Error("Unable to move job.");
    }
    await invalidateJobQueries(queryClient);
    await invalidateStatisticsQueries(queryClient);
  };

  const resizeJob = async (
    jobId: string,
    date: string,
    hour: number,
    duration: number,
  ) => {
    const previous = jobs.find((job) => job.id === jobId);
    updateJobs((prev) =>
      prev.map((job) =>
        job.id === jobId
          ? { ...job, scheduledDate: date, hour, duration }
          : job,
      ),
    );
    try {
      const updated = await patchJobScheduleApi(jobId, date, hour, duration);
      showOverworkWarning(updated);
    } catch {
      if (previous) {
        updateJobs((prev) =>
          prev.map((job) => (job.id === jobId ? previous : job)),
        );
      }
      throw new Error("Unable to resize job.");
    }
    await invalidateJobQueries(queryClient);
    await invalidateStatisticsQueries(queryClient);
  };

  const addJob = async (
    jobData: Omit<Job, "id" | "number"> & { number: number },
  ) => {
    const created = await createJob({
      client_id: jobData.clientId,
      number: jobData.number,
      title: jobData.title,
      info: jobData.info,
      status: jobData.status as "not_started" | "in_progress" | "done",
      job_priority_id: jobData.jobPriorityId || undefined,
      scheduled_date: jobData.scheduledDate,
      due_date: jobData.dueDate,
      hour: jobData.hour,
      duration: jobData.duration,
    });
    if (created?.id)
      updateJobs((prev) => [...prev, normalizeJob({ ...created, ...jobData })]);
    showOverworkWarning(created);
    await invalidateJobQueries(queryClient);
    await invalidateStatisticsQueries(queryClient);
  };

  const addJobGroup = async (
    jobData: Omit<Job, "id" | "number"> & {
      quantity: number;
      distributeDueDates?: boolean;
    },
  ) => {
    const created = await createJobGroup({
      client_id: jobData.clientId,
      title: jobData.title,
      quantity: jobData.quantity,
      distribute_due_dates: jobData.distributeDueDates,
      info: jobData.info,
      status: jobData.status as "not_started" | "in_progress" | "done",
      job_priority_id: jobData.jobPriorityId || undefined,
      scheduled_date: jobData.scheduledDate,
      due_date: jobData.dueDate,
      hour: jobData.hour,
      duration: jobData.duration,
    });
    if (Array.isArray(created))
      updateJobs((prev) => [...prev, ...created.map(normalizeJob)]);
    if (Array.isArray(created) && created.some((job) => job.overworkWarning)) {
      toast.warning("This day is now over your daily work-hours limit.");
    }
    await invalidateJobQueries(queryClient);
    await invalidateStatisticsQueries(queryClient);
  };

  const updateJob = async (jobData: Job) => {
    const updated = await updateJobApi(jobData.id, {
      client_id: jobData.clientId,
      number: jobData.number,
      title: jobData.title,
      info: jobData.info,
      status: jobData.status as "not_started" | "in_progress" | "done",
      job_priority_id: jobData.jobPriorityId || undefined,
      scheduled_date: jobData.scheduledDate,
      due_date: jobData.dueDate,
      hour: jobData.hour,
      duration: jobData.duration,
    });
    if (updated?.id)
      updateJobs((prev) =>
        prev.map((job) =>
          job.id === jobData.id
            ? normalizeJob({ ...updated, ...jobData })
            : job,
        ),
      );
    showOverworkWarning(updated);
    await invalidateJobQueries(queryClient);
  };

  const removeJob = async (id: string) => {
    updateJobs((prev) => prev.filter((job) => job.id !== id));
    try {
      await deleteJobApi(id);
      await invalidateJobQueries(queryClient);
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

  const value = useMemo<JobsContextValue>(
    () => ({
      jobs,
      expenses,
      payments,
      loading,
      moveJob,
      resizeJob,
      addJob,
      addJobGroup,
      updateJob,
      removeJob,
      expensesForJob: (jobId) => expenses.filter((e) => e.jobId === jobId),
      totalsForJobId: (jobId) => totalsForJob(expenses, jobId),
      jobsForClient: (clientId) => jobs.filter((j) => j.clientId === clientId),
      addExpense,
      updateExpense,
      removeExpense,
      addPayment,
      updatePayment,
      removePayment,
      refreshData,
    }),
    [jobs, expenses, payments, loading],
  );

  return <JobsContext.Provider value={value}>{children}</JobsContext.Provider>;
}

export function useJobs() {
  const ctx = useContext(JobsContext);
  if (!ctx) throw new Error("useJobs must be used inside JobsProvider");
  return ctx;
}
