export const expenseCategories = [
  "materials",
  "travel",
  "printing",
  "software",
  "other",
] as const;

export type ExpenseCategory = (typeof expenseCategories)[number];

export type Expense = {
  id: string;
  jobId: string;
  label: string;
  amount: number;
  /** ISO date, yyyy-mm-dd */
  date: string;
  category: ExpenseCategory;
  status?: "due" | "paid";
};

export const categoryLabels: Record<ExpenseCategory, string> = {
  materials: "Materials",
  travel: "Travel",
  printing: "Printing",
  software: "Software",
  other: "Other",
};

export type JobExpenseTotals = {
  spend: number;
};

export function totalsForJob(
  expenses: Expense[],
  jobId: string,
): JobExpenseTotals {
  return expenses
    .filter((e) => e.jobId === jobId)
    .reduce<JobExpenseTotals>(
      (acc, e) => ({
        spend: acc.spend + e.amount,
      }),
      { spend: 0 },
    );
}

export const demoExpenses: Expense[] = [
  {
    id: "e1",
    jobId: "j1",
    label: "Kraft board samples",
    amount: 64,
    date: "2026-08-03",
    category: "materials",
  },
  {
    id: "e2",
    jobId: "j1",
    label: "Studio courier",
    amount: 18,
    date: "2026-08-03",
    category: "travel",
  },
  {
    id: "e3",
    jobId: "j2",
    label: "Proof prints",
    amount: 42.5,
    date: "2026-08-05",
    category: "printing",
  },
  {
    id: "e4",
    jobId: "j3",
    label: "Stock photo licence",
    amount: 89,
    date: "2026-08-02",
    category: "software",
  },
  {
    id: "e5",
    jobId: "j4",
    label: "Ink and gouache",
    amount: 55,
    date: "2026-08-04",
    category: "materials",
  },
  {
    id: "e6",
    jobId: "j6",
    label: "Paper stock pack",
    amount: 120,
    date: "2026-08-06",
    category: "materials",
  },
  {
    id: "e7",
    jobId: "j7",
    label: "Van hire for shoot",
    amount: 95,
    date: "2026-08-05",
    category: "travel",
  },
  {
    id: "e8",
    jobId: "j7",
    label: "Lighting gels",
    amount: 27.4,
    date: "2026-08-05",
    category: "materials",
  },
  {
    id: "e9",
    jobId: "j9",
    label: "Vinyl test cut",
    amount: 38,
    date: "2026-08-07",
    category: "printing",
  },
];
