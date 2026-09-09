import {
  Archive,
  ArchiveRestore,
  Mail,
  Phone,
  Briefcase,
  StickyNote,
  Pencil,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { StatusPill } from "./StatusPill";
import { GooglyEyes } from "./GooglyEyes";
import { type Client } from "@/data/clients";
import { paintForIndex } from "@/data/themes";
import { useClients } from "@/context/clients-context";
import { useJobs } from "@/context/jobs-context";
import { useTheme } from "@/context/theme-context";
import { cn } from "@/lib/utils";
import { AddClientDialog } from "./AddClientDialog";

function ClientJobExpenses({ clientId }: { clientId: string }) {
  const { jobsForClient, totalsForJobId } = useJobs();
  const jobs = jobsForClient(clientId);
  const rows = jobs
    .map((job) => ({ job, totals: totalsForJobId(job.id) }))
    .filter((r) => r.totals.spend > 0);

  if (rows.length === 0) return null;

  const spend = rows.reduce((s, r) => s + r.totals.spend, 0);
  const billable = rows.reduce((s, r) => s + r.totals.billable, 0);

  return (
    <section className="mt-4 rounded-3xl bg-card p-5 craft-shadow">
      <h4 className="font-display text-sm font-bold tracking-wide">
        Job expenses
      </h4>
      <ul className="mt-3 space-y-2.5">
        {rows.map(({ job, totals }) => (
          <li
            key={job.id}
            className="flex items-center justify-between gap-3"
          >
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">
                #{job.number} · {job.title}
              </span>
              <span className="block text-[11px] text-muted-foreground">
                ${totals.billable.toLocaleString()} rebilled · $
                {totals.absorbed.toLocaleString()} absorbed
              </span>
            </span>
            <span className="shrink-0 text-sm font-bold">
              ${totals.spend.toLocaleString()}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[11px] font-semibold text-muted-foreground">
        Total spend ${spend.toLocaleString()} · rebilled $
        {billable.toLocaleString()}
      </p>
    </section>
  );
}

export function ClientDetailSheet({
  client,
  onOpenChange,
}: {
  client: Client | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { archiveClient, paintIndex, restoreClient } = useClients();
  const { refreshData } = useJobs();
  const { theme } = useTheme();
  const paint = client ? paintForIndex(paintIndex(client.id), theme) : null;

  const handleArchive = async () => {
    if (!client) return;

    if (client.archived) {
      await restoreClient(client.id);
      return;
    }

    await archiveClient(client.id);
    await refreshData();
    onOpenChange(false);
  };

  return (
    <Sheet
      open={!!client}
      onOpenChange={onOpenChange}
    >
      <SheetContent
        side="right"
        className="w-full overflow-y-auto border-none bg-background p-0 sm:max-w-md"
      >
        {client && (
          <div className="p-6">
            <div
              className={cn(
                "group flex flex-col items-center rounded-t-[2rem] rounded-b-[3rem] px-6 py-6 craft-shadow",
                paint?.bg,
                paint?.text,
              )}
            >
              <GooglyEyes />
              <SheetHeader className="items-center space-y-1 p-0">
                <SheetTitle className="mt-3 font-display text-xl font-bold tracking-wide">
                  {client.name}
                </SheetTitle>
              </SheetHeader>
              <p className="text-xs font-medium opacity-80">{client.company}</p>
              <StatusPill
                status={client.status}
                className="mt-3 bg-card/80"
              />
            </div>

            <div className="mt-6 space-y-3">
              <Row
                icon={<Mail className="h-4 w-4" />}
                label="Email"
                value={client.email}
              />
              <Row
                icon={<Phone className="h-4 w-4" />}
                label="Phone"
                value={client.phone}
              />
              <Row
                icon={<Briefcase className="h-4 w-4" />}
                label="Project"
                value={client.project}
              />
            </div>

            <section className="mt-6 rounded-3xl bg-card p-5 craft-shadow">
              <h4 className="font-display text-sm font-bold tracking-wide">
                Payment history
              </h4>
              {client.payments.length === 0 ? (
                <p className="mt-3 text-xs text-muted-foreground">
                  No payments recorded yet.
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {client.payments.map((p) => (
                    <li
                      key={p.id}
                      className="flex items-center justify-between gap-3"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold">
                          {p.label}
                        </span>
                        <span className="block text-[11px] text-muted-foreground">
                          {p.date}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <span className="text-sm font-bold">
                          ${p.amount.toLocaleString()}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[10px] font-semibold",
                            p.paid ? "bg-sage/45" : "bg-rose/45",
                          )}
                        >
                          {p.paid ? "Paid" : "Due"}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <ClientJobExpenses clientId={client.id} />

            <AddClientDialog
              client={client}
              onSuccess={() => onOpenChange(false)}
              trigger={
                <button
                  type="button"
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground craft-shadow hover:-translate-y-0.5"
                >
                  <Pencil className="h-4 w-4" /> Edit client
                </button>
              }
            />

            <section className="mt-4 rounded-3xl bg-accent/50 p-5">
              <h4 className="flex items-center gap-2 font-display text-sm font-bold tracking-wide">
                <StickyNote className="h-4 w-4" /> Notes
              </h4>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {client.notes}
              </p>
            </section>

            <button
              type="button"
              onClick={() => void handleArchive()}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-card px-4 py-3 text-sm font-semibold text-muted-foreground craft-shadow hover:bg-accent"
            >
              {client.archived ? (
                <ArchiveRestore className="h-4 w-4" />
              ) : (
                <Archive className="h-4 w-4" />
              )}
              {client.archived ? "Restore client" : "Archive client"}
            </button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

function Row({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-card px-4 py-3 craft-shadow">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent/60 text-foreground/70">
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-[11px] text-muted-foreground">{label}</span>
        <span className="block truncate text-sm font-semibold">{value}</span>
      </span>
    </div>
  );
}
