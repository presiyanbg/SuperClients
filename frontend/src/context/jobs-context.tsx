import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { type Job } from "@/data/jobs";
import {
  totalsForJob,
  type Expense,
  type JobExpenseTotals,
} from "@/data/expenses";
import { fetchJobs, fetchExpenses, createExpense, updateExpenseApi, deleteExpenseApi, patchJobScheduleApi } from "@/lib/api";

type JobsContextValue = {
  jobs: Job[];
  expenses: Expense[];
  loading: boolean;
  moveJob: (jobId: string, date: string, hour: number) => Promise<void>;

  expensesForJob: (jobId: string) => Expense[];
  totalsForJobId: (jobId: string) => JobExpenseTotals;
  jobsForClient: (clientId: string) => Job[];
  addExpense: (expense: Omit<Expense, "id">) => Promise<void>;
  updateExpense: (id: string, patch: Partial<Omit<Expense, "id" | "jobId">>) => Promise<void>;
  removeExpense: (id: string) => Promise<void>;
  refreshData: () => Promise<void>;
};


const JobsContext = createContext<JobsContextValue | null>(null);

function normalizeJob(j: any): Job {
  return {
    id: j.id,
    clientId: j.clientId || j.client_id || "",
    number: j.number || 1,
    title: j.title || "Untitled Job",
    status: (typeof j.status === "string" ? j.status : j.workStatus?.key) || "pending-work",
    date: j.date || "2026-08-03",
    hour: j.hour == null ? null : Number(j.hour),
    duration: j.duration ?? 1,
  };
}

function normalizeExpense(e: any): Expense {
  return {
    id: e.id,
    jobId: e.jobId || e.job_id || "",
    label: e.label || "Expense",
    amount: typeof e.amount === "number" ? e.amount : parseFloat(e.amount) || 0,
    date: e.date || "2026-08-03",
    category: e.category || "materials",
    billable: !!e.billable,
    markup: e.markup,
    rebillPaid: !!(e.rebillPaid ?? e.rebill_paid),
  };
}

export function JobsProvider({ children }: { children: ReactNode }) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshData = async () => {
    try {
      setLoading(true);
      const [apiJobs, apiExpenses] = await Promise.all([fetchJobs(), fetchExpenses()]);
      if (Array.isArray(apiJobs)) {
        setJobs(apiJobs.map(normalizeJob));
      }
      if (Array.isArray(apiExpenses)) {
        setExpenses(apiExpenses.map(normalizeExpense));
      }
    } catch {
      setJobs([]);
      setExpenses([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  const addExpense = async (expenseData: Omit<Expense, "id">) => {
    const created = await createExpense({
      job_id: expenseData.jobId,
      label: expenseData.label,
      amount: expenseData.amount,
      date: expenseData.date,
      category: expenseData.category,
      billable: expenseData.billable,
      markup: expenseData.markup,
      rebill_paid: expenseData.rebillPaid,
    });
    if (created?.id) {
      const normalized = normalizeExpense({ ...created, ...expenseData });
      setExpenses((prev) => [...prev, normalized]);
    }
  };

  const updateExpense = async (id: string, patch: Partial<Omit<Expense, "id" | "jobId">>) => {
    setExpenses((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
    try {
      await updateExpenseApi(id, {
        label: patch.label,
        amount: patch.amount,
        date: patch.date,
        category: patch.category,
        billable: patch.billable,
        markup: patch.markup,
        rebill_paid: patch.rebillPaid,
      });
    } catch {
      // Ignore API error for optimistic update
    }
  };

  const removeExpense = async (id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    try {
      await deleteExpenseApi(id);
    } catch {
      // Ignore API error
    }
  };

  const moveJob = async (jobId: string, date: string, hour: number) => {
    setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, date, hour } : j)));
    try {
      await patchJobScheduleApi(jobId, date, hour);
    } catch {
      // Ignore API error for optimistic update
    }
  };

  const value = useMemo<JobsContextValue>(
    () => ({
      jobs,
      expenses,
      loading,
      moveJob,
      expensesForJob: (jobId) => expenses.filter((e) => e.jobId === jobId),
      totalsForJobId: (jobId) => totalsForJob(expenses, jobId),
      jobsForClient: (clientId) => jobs.filter((j) => j.clientId === clientId),
      addExpense,
      updateExpense,
      removeExpense,
      refreshData,
    }),
    [jobs, expenses, loading],
  );



  return <JobsContext.Provider value={value}>{children}</JobsContext.Provider>;
}


export function useJobs() {
  const ctx = useContext(JobsContext);
  if (!ctx) throw new Error("useJobs must be used inside JobsProvider");
  return ctx;
}
