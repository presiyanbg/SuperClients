import { type ClientNote, formatHours } from "@/data/notes";

export function NoteCard({
  note,
  showClient = false,
}: {
  note: ClientNote;
  showClient?: boolean;
}) {
  const date = new Date(note.createdAt).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const hasTiming = note.plannedTime !== null && note.actualTimeChoice !== null;

  return (
    <article className="rounded-3xl bg-card p-5 craft-shadow">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {showClient && note.clientName && (
            <p className="mb-1 truncate text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
              {note.clientName}
            </p>
          )}

          <h3 className="truncate font-display text-sm font-bold tracking-wide">
            {note.taskName || "General client note"}
          </h3>

          {hasTiming && (
            <p className="mt-1 text-xs text-muted-foreground">
              Planned {formatHours(note.plannedTime)} · Actual{" "}
              {formatHours(note.actualTimeChoice)}
            </p>
          )}
        </div>

        <time className="shrink-0 text-[11px] font-medium text-muted-foreground">
          {date}
        </time>
      </div>

      {note.noteText && (
        <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-foreground/80">
          {note.noteText}
        </p>
      )}
    </article>
  );
}
