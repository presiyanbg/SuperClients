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
  /** When true, the cost is rebilled to the client and appears in their ledger. */
  billable: boolean;
  /** Optional percentage added on top when rebilling. */
  markup?: number;
  /** Whether the client has settled the rebilled line. */
  rebillPaid?: boolean;
  status?: "due" | "paid";
};

export const categoryLabels: Record<ExpenseCategory, string> = {
  materials: "Materials",
  travel: "Travel",
  printing: "Printing",
  software: "Software",
  other: "Other",
};

/** Amount charged to the client for a billable expense (cost + markup). */
export function rebillAmount(expense: Expense) {
  return (
    Math.round(expense.amount * (1 + (expense.markup ?? 0) / 100) * 100) / 100
  );
}

export type JobExpenseTotals = {
  /** Everything spent on the job. */
  spend: number;
  /** What gets rebilled to the client (with markup). */
  billable: number;
  /** Cost you carry yourself. */
  absorbed: number;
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
        billable: acc.billable + (e.billable ? rebillAmount(e) : 0),
        absorbed: acc.absorbed + (e.billable ? 0 : e.amount),
      }),
      { spend: 0, billable: 0, absorbed: 0 },
    );
}

export function billableTotal(expenses: Expense[]) {
  return expenses
    .filter((e) => e.billable)
    .reduce((sum, e) => sum + rebillAmount(e), 0);
}

/** True when a job carries billable expenses the client hasn't paid yet. */
export function hasUnbilledExpenses(expenses: Expense[], jobId: string) {
  return expenses.some((e) => e.jobId === jobId && e.billable && !e.rebillPaid);
}

export const demoExpenses: Expense[] = [
  {
    id: "e1",
    jobId: "j1",
    label: "Kraft board samples",
    amount: 64,
    date: "2026-08-03",
    category: "materials",
    billable: true,
    markup: 10,
  },
  {
    id: "e2",
    jobId: "j1",
    label: "Studio courier",
    amount: 18,
    date: "2026-08-03",
    category: "travel",
    billable: false,
  },
  {
    id: "e3",
    jobId: "j2",
    label: "Proof prints",
    amount: 42.5,
    date: "2026-08-05",
    category: "printing",
    billable: true,
    rebillPaid: true,
  },
  {
    id: "e4",
    jobId: "j3",
    label: "Stock photo licence",
    amount: 89,
    date: "2026-08-02",
    category: "software",
    billable: true,
  },
  {
    id: "e5",
    jobId: "j4",
    label: "Ink and gouache",
    amount: 55,
    date: "2026-08-04",
    category: "materials",
    billable: false,
  },
  {
    id: "e6",
    jobId: "j6",
    label: "Paper stock pack",
    amount: 120,
    date: "2026-08-06",
    category: "materials",
    billable: true,
    markup: 15,
  },
  {
    id: "e7",
    jobId: "j7",
    label: "Van hire for shoot",
    amount: 95,
    date: "2026-08-05",
    category: "travel",
    billable: true,
  },
  {
    id: "e8",
    jobId: "j7",
    label: "Lighting gels",
    amount: 27.4,
    date: "2026-08-05",
    category: "materials",
    billable: false,
  },
  {
    id: "e9",
    jobId: "j9",
    label: "Vinyl test cut",
    amount: 38,
    date: "2026-08-07",
    category: "printing",
    billable: true,
    markup: 20,
  },
];
