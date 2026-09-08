import { useState } from "react";
import { cn } from "@/lib/utils";
import { paintForIndex } from "@/data/themes";
import { useTheme } from "@/context/theme-context";
import { useClients } from "@/context/clients-context";
import { useJobs } from "@/context/jobs-context";
import { hasUnbilledExpenses } from "@/data/expenses";
import { formatHour, weekDays, workingHours, type Job } from "@/data/jobs";
import { GooglyEyes } from "./GooglyEyes";

const ROW = 60;
const GAP = 8;

function jobEnd(job: Job) {
    const last = workingHours[workingHours.length - 1]!;
    return Math.min(job.hour! + Math.max(1, job.duration), last + 1);
}

export function JobsCalendar({
    jobs,
    activeJobId,
    onSelect,
    onMove,
}: {
    jobs: Job[];
    activeJobId: string | null;
    onSelect: (job: Job) => void;
    onMove?: (jobId: string, date: string, hour: number) => void;
}) {
    const { clients, paintIndex } = useClients();
    const { expenses } = useJobs();
    const { theme } = useTheme();
    const [draggingId, setDraggingId] = useState<string | null>(null);
    const [over, setOver] = useState<{ date: string; hour: number } | null>(null);
    const firstHour = workingHours[0]!;
    const columnHeight = workingHours.length * ROW + (workingHours.length - 1) * GAP;

    return (
        <div className="h-full overflow-auto rounded-3xl bg-card p-3 craft-shadow sm:p-4">
            <div className="min-w-[42rem]">
                <div className="grid grid-cols-[3.5rem_repeat(5,minmax(0,1fr))] gap-2">
                    <span />
                    {weekDays.map((day) => (
                        <span key={day.date} className="rounded-full bg-accent/50 py-1.5 text-center text-[11px] font-semibold">
                            {day.short}
                        </span>
                    ))}
                </div>
                <div className="mt-2 grid grid-cols-[3.5rem_repeat(5,minmax(0,1fr))] gap-2">
                    <div className="flex flex-col" style={{ gap: GAP }}>
                        {workingHours.map((hour) => (
                            <span key={hour} className="flex items-center justify-end text-[11px] font-semibold text-muted-foreground" style={{ height: ROW }}>
                                {formatHour(hour)}
                            </span>
                        ))}
                    </div>
                    {weekDays.map((day) => {
                        const dayJobs = jobs.filter((job) => job.date === day.date && job.hour !== null);
                        return (
                            <div key={day.date} className="relative" style={{ height: columnHeight }}>
                                <div className="flex flex-col" style={{ gap: GAP }}>
                                    {workingHours.map((hour) => (
                                        <span
                                            key={hour}
                                            aria-hidden
                                            onDragOver={(event) => {
                                                if (!draggingId && !event.dataTransfer.types.includes("text/plain")) return;
                                                event.preventDefault();
                                                setOver({ date: day.date, hour });
                                            }}
                                            onDragLeave={() => setOver((previous) => previous?.date === day.date && previous.hour === hour ? null : previous)}
                                            onDrop={(event) => {
                                                event.preventDefault();
                                                const id = draggingId ?? event.dataTransfer.getData("text/plain");
                                                if (id) onMove?.(id, day.date, hour);
                                                setDraggingId(null);
                                                setOver(null);
                                            }}
                                            className={cn("rounded-2xl bg-muted/45 transition-colors", over?.date === day.date && over.hour === hour && "bg-primary/25 ring-2 ring-primary/40")}
                                            style={{ height: ROW }}
                                        />
                                    ))}
                                </div>
                                {dayJobs.map((job) => {
                                    const client = clients.find((item) => item.id === job.clientId);
                                    const paint = paintForIndex(paintIndex(job.clientId), theme);
                                    const active = activeJobId === job.id;
                                    const span = jobEnd(job) - job.hour!;
                                    return (
                                        <button
                                            key={job.id}
                                            type="button"
                                            draggable
                                            onDragStart={(event) => {
                                                setDraggingId(job.id);
                                                event.dataTransfer.effectAllowed = "move";
                                                event.dataTransfer.setData("text/plain", job.id);
                                            }}
                                            onDragEnd={() => {
                                                setDraggingId(null);
                                                setOver(null);
                                            }}
                                            onClick={() => onSelect(job)}
                                            aria-pressed={active}
                                            className={cn("absolute inset-x-0 flex cursor-grab flex-col items-start overflow-hidden rounded-2xl px-2.5 py-1.5 text-left active:cursor-grabbing", "craft-shadow transition-all duration-200 hover:-translate-y-0.5 hover:craft-shadow-lift", "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40", active && "-translate-y-0.5 craft-shadow-lift ring-4 ring-ring/50", draggingId === job.id && "pointer-events-none opacity-50", paint.bg, paint.text)}
                                            style={{ top: (job.hour! - firstHour) * (ROW + GAP), height: span * ROW + (span - 1) * GAP }}
                                        >
                                            <GooglyEyes size="xs" className="justify-start" />
                                            <span className="mt-0.5 flex w-full items-center gap-1 text-[11px] font-semibold">
                                                <span className="truncate">{client?.name ?? "Client"} #{job.number}</span>
                                                {hasUnbilledExpenses(expenses, job.id) && <span aria-label="Unpaid rebilled expenses" className="h-1.5 w-1.5 shrink-0 rounded-full bg-foreground/60" />}
                                            </span>
                                            <span className="block w-full truncate text-[10px] font-medium opacity-75">{job.title}</span>
                                            {span > 1 && <span className="mt-auto block w-full truncate text-[10px] font-semibold opacity-75">{formatHour(job.hour!)} – {formatHour(jobEnd(job))}</span>}
                                        </button>
                                    );
                                })}
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
