export type ExpenseCategory = string;

export type Expense = {
  id: string;
  clientId: string;
  taskId: string | null;
  taskOccurrenceDate?: string | null;
  label: string;
  amount: number;
  /** ISO date, yyyy-mm-dd */
  date: string;
  category: ExpenseCategory;
  status?: "due" | "paid";
};

export type TaskExpenseTotals = {
  spend: number;
};

export function totalsForTask(
  expenses: Expense[],
  taskId: string,
): TaskExpenseTotals {
  return expenses
    .filter((e) => e.taskId === taskId)
    .reduce<TaskExpenseTotals>(
      (acc, e) => ({
        spend: acc.spend + e.amount,
      }),
      { spend: 0 },
    );
}

export const demoExpenses: Expense[] = [
  {
    id: "e1",
    taskId: "j1",
    label: "Kraft board samples",
    amount: 64,
    date: "2026-08-03",
    category: "materials",
  },
  {
    id: "e2",
    taskId: "j1",
    label: "Studio courier",
    amount: 18,
    date: "2026-08-03",
    category: "travel",
  },
  {
    id: "e3",
    taskId: "j2",
    label: "Proof prints",
    amount: 42.5,
    date: "2026-08-05",
    category: "printing",
  },
  {
    id: "e4",
    taskId: "j3",
    label: "Stock photo licence",
    amount: 89,
    date: "2026-08-02",
    category: "software",
  },
  {
    id: "e5",
    taskId: "j4",
    label: "Ink and gouache",
    amount: 55,
    date: "2026-08-04",
    category: "materials",
  },
  {
    id: "e6",
    taskId: "j6",
    label: "Paper stock pack",
    amount: 120,
    date: "2026-08-06",
    category: "materials",
  },
  {
    id: "e7",
    taskId: "j7",
    label: "Van hire for shoot",
    amount: 95,
    date: "2026-08-05",
    category: "travel",
  },
  {
    id: "e8",
    taskId: "j7",
    label: "Lighting gels",
    amount: 27.4,
    date: "2026-08-05",
    category: "materials",
  },
  {
    id: "e9",
    taskId: "j9",
    label: "Vinyl test cut",
    amount: 38,
    date: "2026-08-07",
    category: "printing",
  },
];
