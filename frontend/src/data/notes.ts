export type TimeReflection = "under" | "as_planned" | "over";

export type ClientNote = {
  id: string;
  clientId: string;
  clientName?: string | null;
  taskId: string | null;
  taskOccurrenceDate?: string | null;
  taskName: string | null;
  plannedTime: number | null;
  actualTimeChoice: number | null;
  wasTimeAsPlanned: TimeReflection | null;
  noteText: string;
  createdAt: string;
};

export function formatHours(hours: number) {
  const totalMinutes = Math.round(hours * 60);
  const wholeHours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (wholeHours === 0) return `${minutes}m`;
  if (minutes === 0) return `${wholeHours}h`;
  return `${wholeHours}h ${minutes}m`;
}

export function normalizedTaskName(title: string) {
  return title
    .trim()
    .toLowerCase()
    .replace(/\s+\d{1,3}$/, "")
    .replace(/\s+/g, " ");
}
