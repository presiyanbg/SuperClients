import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { demoJobs, type Job } from "@/data/jobs";
import {
  demoExpenses,
  totalsForJob,
  type Expense,
  type JobExpenseTotals,
} from "@/data/expenses";

type JobsContextValue = {
  jobs: Job[];
  expenses: Expense[];
  moveJob: (jobId: string, date: string, hour: number) => void;
  expensesForJob: (jobId: string) => Expense[];
  totalsForJobId: (jobId: string) => JobExpenseTotals;
  jobsForClient: (clientId: string) => Job[];
  addExpense: (expense: Omit<Expense, "id">) => void;
  updateExpense: (id: string, patch: Partial<Omit<Expense, "id" | "jobId">>) => void;
  removeExpense: (id: string) => void;
};

const JobsContext = createContext<JobsContextValue | null>(null);

export function JobsProvider({ children }: { children: ReactNode }) {
  const [jobs, setJobs] = useState<Job[]>(demoJobs);
  const [expenses, setExpenses] = useState<Expense[]>(demoExpenses);

  const value = useMemo<JobsContextValue>(
    () => ({
      jobs,
      expenses,
      moveJob: (jobId, date, hour) =>
        setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, date, hour } : j))),
      expensesForJob: (jobId) => expenses.filter((e) => e.jobId === jobId),
      totalsForJobId: (jobId) => totalsForJob(expenses, jobId),
      jobsForClient: (clientId) => jobs.filter((j) => j.clientId === clientId),
      addExpense: (expense) =>
        setExpenses((prev) => [...prev, { ...expense, id: `e${Date.now()}` }]),
      updateExpense: (id, patch) =>
        setExpenses((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e))),
      removeExpense: (id) => setExpenses((prev) => prev.filter((e) => e.id !== id)),
    }),
    [jobs, expenses],
  );

  return <JobsContext.Provider value={value}>{children}</JobsContext.Provider>;
}

export function useJobs() {
  const ctx = useContext(JobsContext);
  if (!ctx) throw new Error("useJobs must be used inside JobsProvider");
  return ctx;
}
