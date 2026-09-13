export type TimeReflection = "under" | "as_planned" | "over";

export type ClientNote = {
  id: string;
  clientId: string;
  clientName?: string | null;
  taskId: string | null;
  taskName: string | null;
  plannedTime: number | null;
  actualTimeChoice: number | null;
  wasTimeAsPlanned: TimeReflection | null;
  noteText: string;
  createdAt: string;
};

export function formatHours(hours: number) {
  return `${hours % 1 === 0 ? hours : hours.toFixed(1)}h`;
}

export function normalizedTaskName(title: string) {
  return title
    .trim()
    .toLowerCase()
    .replace(/\s+\d{1,3}$/, "")
    .replace(/\s+/g, " ");
}
