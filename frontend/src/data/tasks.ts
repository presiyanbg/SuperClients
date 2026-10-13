export type TaskStatus = string;
export const MINIMUM_TASK_DURATION_HOURS = 5 / 60;

export type Task = {
  id: string;
  seriesId?: string;
  occurrenceDate?: string | null;
  isRecurring?: boolean;
  clientId: string;
  /** Per-client task number, e.g. #1, #2 */
  number: number;
  title: string;
  info?: string;
  status: TaskStatus;
  /** Planned work date, ISO yyyy-mm-dd. */
  scheduledDate: string;
  /** Deadline, ISO yyyy-mm-dd. */
  dueDate: string;
  /** Start hour in 24h time — calendar covers 8..17 (8am–6pm). */
  hour: number | null;
  /** Length in hours (1 = a single block). Clamped to the end of the day. */
  duration: number;
  overworkWarning?: boolean;
  taskPriorityId?: string | null;
  taskPriority?: TaskPriority | null;
  recurrenceFrequency?: "daily" | "weekly" | "monthly" | "yearly" | null;
  recurrenceInterval?: number | null;
  recurrenceWeekdays?: number[] | null;
  recurrenceEndsOn?: string | null;
  recurrenceCount?: number | null;
};

export type TaskPriority = {
  id: string;
  name: string;
  sortOrder: number;
};

export type TaskPayment = {
  id: string;
  clientId: string;
  taskId: string | null;
  taskOccurrenceDate?: string | null;
  label: string;
  amount: number;
  date: string;
  status?: "due" | "paid";
  paid: boolean;
  isRecurring?: boolean;
  recurrenceFrequency?: "weekly" | "biweekly" | "monthly" | null;
  recurrenceEndsAt?: string | null;
  recurringPaymentId?: string | null;
};

export function formatHour(hour: number) {
  const totalMinutes = Math.round(hour * 60);
  const wholeHour = Math.floor(totalMinutes / 60) % 24;
  const minutes = totalMinutes % 60;
  const suffix = wholeHour >= 12 ? "pm" : "am";
  const h = wholeHour % 12 === 0 ? 12 : wholeHour % 12;
  return `${h}${minutes === 0 ? "" : `:${String(minutes).padStart(2, "0")}`}${suffix}`;
}

/** Monday of the demo week. */
export const weekStart = "2026-08-03";

export function getCurrentWeekStart(date = new Date()) {
  const monday = new Date(date);
  const day = monday.getDay() || 7;
  monday.setDate(monday.getDate() - day + 1);

  return `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, "0")}-${String(
    monday.getDate(),
  ).padStart(2, "0")}`;
}

export const weekDays: Array<{ date: string; label: string; short: string }> = [
  { date: "2026-08-03", label: "Monday", short: "Mon 3" },
  { date: "2026-08-04", label: "Tuesday", short: "Tue 4" },
  { date: "2026-08-05", label: "Wednesday", short: "Wed 5" },
  { date: "2026-08-06", label: "Thursday", short: "Thu 6" },
  { date: "2026-08-07", label: "Friday", short: "Fri 7" },
];

const weekdayLabels = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const weekdayShortLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function getWeekDays(start: string, showWeekends = true) {
  const date = new Date(`${start}T00:00:00Z`);
  return weekdayLabels.slice(0, showWeekends ? 7 : 5).map((label, index) => {
    const day = new Date(date);
    day.setUTCDate(date.getUTCDate() + index);
    const dateString = day.toISOString().slice(0, 10);
    return {
      date: dateString,
      label,
      short: `${weekdayShortLabels[index]} ${day.getUTCDate()}`,
    };
  });
}

export function isoWeekKey(dateString: string) {
  const date = new Date(`${dateString}T00:00:00Z`);
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil(
    ((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7,
  );
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

export const demoTasks: Task[] = [
  {
    id: "j1",
    clientId: "c1",
    number: 1,
    title: "Packaging mockups",
    status: "pending-work",
    scheduledDate: "2026-08-03",
    dueDate: "2026-08-07",
    hour: 9,
    duration: 2,
  },
  {
    id: "j2",
    clientId: "c1",
    number: 2,
    title: "Label print check",
    status: "pending-payment",
    scheduledDate: "2026-08-05",
    dueDate: "2026-08-05",
    hour: 14,
    duration: 1,
  },
  {
    id: "j3",
    clientId: "c2",
    number: 1,
    title: "Portfolio build",
    status: "pending-payment",
    scheduledDate: "2026-08-03",
    dueDate: "2026-08-14",
    hour: 13,
    duration: 3,
  },
  {
    id: "j4",
    clientId: "c3",
    number: 1,
    title: "Menu illustrations",
    status: "completed",
    scheduledDate: "2026-08-04",
    dueDate: "2026-08-07",
    hour: 10,
    duration: 2,
  },
  {
    id: "j5",
    clientId: "c4",
    number: 1,
    title: "Zine spreads",
    status: "pending-work",
    scheduledDate: "2026-08-04",
    dueDate: "2026-08-11",
    hour: 16,
    duration: 1,
  },
  {
    id: "j6",
    clientId: "c4",
    number: 2,
    title: "Paper stock samples",
    status: "pending-work",
    scheduledDate: "2026-08-06",
    dueDate: "2026-08-08",
    hour: 8,
    duration: 2,
  },
  {
    id: "j7",
    clientId: "c5",
    number: 1,
    title: "Shop photo session",
    status: "pending-payment",
    scheduledDate: "2026-08-05",
    dueDate: "2026-08-05",
    hour: 11,
    duration: 4,
  },
  {
    id: "j8",
    clientId: "c6",
    number: 1,
    title: "Winter menu chat",
    status: "completed",
    scheduledDate: "2026-08-06",
    dueDate: "2026-08-06",
    hour: 15,
    duration: 1,
  },
  {
    id: "j9",
    clientId: "c7",
    number: 1,
    title: "Signage artwork",
    status: "pending-work",
    scheduledDate: "2026-08-07",
    dueDate: "2026-08-21",
    hour: 9,
    duration: 2,
  },
  {
    id: "j10",
    clientId: "c2",
    number: 2,
    title: "Handover call",
    status: "pending-work",
    scheduledDate: "2026-08-07",
    dueDate: "2026-08-07",
    hour: 12,
    duration: 1,
  },
];
