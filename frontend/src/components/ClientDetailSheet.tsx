import {
  Archive,
  Mail,
  Phone,
  Briefcase,
  StickyNote,
  Pencil,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { StatusPill } from "./StatusPill";
import { GooglyEyes } from "./GooglyEyes";
import { type Client, type ClientExpense, type Payment } from "@/data/clients";
import { paintForIndex } from "@/data/themes";
import { useClients } from "@/context/clients-context";
import { useTheme } from "@/context/theme-context";
import { cn } from "@/lib/utils";
import { AddClientDialog } from "./AddClientDialog";
import { ClientNotesPreview } from "./ClientNotesPreview";
import { TimeDreamerBadge } from "./TimeDreamerBadge";

function RecentPayments({ payments }: { payments: Payment[] }) {
  return (
    <section className="rounded-3xl bg-card p-5 craft-shadow">
      <h4 className="font-display text-sm font-bold tracking-wide">
        Recent payments
      </h4>
      {payments.length === 0 ? (
        <p className="mt-3 text-xs text-muted-foreground">
          No payments recorded yet.
        </p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {payments.map((payment) => {
            const paid = payment.status === "paid" || payment.paid === true;

            return (
              <li
                key={payment.id}
                className="flex items-center justify-between gap-3"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">
                    {payment.label}
                  </span>

                  <span className="block text-[11px] text-muted-foreground">
                    {payment.date}
                  </span>
                </span>

                <span className="flex shrink-0 items-center gap-2">
                  <span className="text-sm font-bold">
                    ${payment.amount.toLocaleString()}
                  </span>

                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[10px] font-semibold",
                      paid ? "bg-sage/45" : "bg-rose/45",
                    )}
                  >
                    {paid ? "Paid" : "Due"}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function RecentExpenses({ expenses }: { expenses: ClientExpense[] }) {
  return (
    <section className="rounded-3xl bg-card p-5 craft-shadow">
      <h4 className="font-display text-sm font-bold tracking-wide">
        Recent expenses
      </h4>

      {expenses.length === 0 ? (
        <p className="mt-3 text-xs text-muted-foreground">
          No expenses recorded yet.
        </p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {expenses.map((expense) => (
            <li
              key={expense.id}
              className="flex items-center justify-between gap-3"
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">
                  {expense.label}
                </span>

                <span className="block text-[11px] text-muted-foreground">
                  {expense.date}
                </span>
              </span>

              <span className="shrink-0 text-sm font-bold">
                ${expense.amount.toLocaleString()}
              </span>
            </li>
          ))}
        </ul>
      )}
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
  const { archiveClient, clients, paintIndex } = useClients();
  const { theme } = useTheme();
  const currentClient = client
    ? clients.find((item) => item.id === client.id) || client
    : null;
  const paint = currentClient
    ? paintForIndex(paintIndex(currentClient.id), theme)
    : null;

  const handleArchive = async () => {
    if (!currentClient) return;

    await archiveClient(currentClient.id);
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
        {currentClient && (
          <div className="p-6">
            <div
              className={cn(
                "group flex flex-col items-center rounded-t-[2rem] rounded-b-[3rem] px-6 py-6 craft-shadow",
              )}
              style={paint ?? undefined}
            >
              <GooglyEyes />
              <SheetHeader className="items-center space-y-1 p-0">
                <SheetTitle className="mt-3 font-display text-xl font-bold tracking-wide !text-inherit">
                  {currentClient.name}
                </SheetTitle>
              </SheetHeader>

              {currentClient.timeDreamer && <TimeDreamerBadge className="mt-1" />}

              <p className="text-xs font-medium">
                {currentClient.company}
              </p>
              <StatusPill
                status={currentClient.status}
                className="mt-3 bg-card/80"
              />

              <AddClientDialog
                client={currentClient}
                onSuccess={() => onOpenChange(false)}
                trigger={
                  <button
                    type="button"
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-card/80 px-4 py-2 text-xs font-bold text-foreground transition-colors hover:bg-card"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit client
                  </button>
                }
              />
            </div>

            <div className="mt-6 space-y-3">
              <Row
                icon={<Mail className="h-4 w-4" />}
                label="Email"
                value={currentClient.email}
              />
              <Row
                icon={<Phone className="h-4 w-4" />}
                label="Phone"
                value={currentClient.phone}
              />
              <Row
                icon={<Briefcase className="h-4 w-4" />}
                label="Project"
                value={currentClient.project}
              />
            </div>

            <div className="mt-6 space-y-4">
              <RecentPayments payments={currentClient.payments} />

              <RecentExpenses expenses={currentClient.expenses || []} />

              <Link
                to="/finances"
                onClick={() => onOpenChange(false)}
                className="inline-flex w-full items-center justify-center rounded-full bg-accent px-4 py-3 text-sm font-semibold craft-shadow hover:-translate-y-0.5"
              >
                Check all finances
              </Link>
            </div>

            <section className="mt-4 rounded-3xl bg-accent/50 p-5">
              <h4 className="flex items-center gap-2 font-display text-sm font-bold tracking-wide">
                <StickyNote className="h-4 w-4" /> About
              </h4>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {currentClient.about}
              </p>
            </section>

            <ClientNotesPreview clientId={currentClient.id} />

            <button
              type="button"
              onClick={() => void handleArchive()}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-card px-4 py-3 text-sm font-semibold text-muted-foreground craft-shadow hover:bg-accent"
            >
              <Archive className="h-4 w-4" />
              Archive client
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
