import { Link } from "@tanstack/react-router";
import { Coffee, Heart, Receipt, Sparkles, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { BalanceSummary } from "@/lib/api";

function formatHours(hours: number) {
  return Number.isInteger(hours) ? String(hours) : hours.toFixed(1);
}

export function WeeklyBalanceIndicator({ balance }: { balance: BalanceSummary }) {
  const totalHours = balance.week.task_hours + balance.week.moment_hours;
  const momentShare = totalHours
    ? Math.round((balance.week.moment_hours / totalHours) * 100)
    : 0;

  return (
    <section
      data-testid="weekly-balance-indicator"
      className="rounded-3xl bg-card p-5 craft-shadow"
    >
      <div className="flex items-center gap-4">
        <div
          className="grid h-16 w-16 shrink-0 place-items-center rounded-full text-sm font-bold"
          style={{
            background: `conic-gradient(var(--primary) ${momentShare}%, var(--secondary) 0)`,
          }}
          aria-label={`${momentShare}% of planned time is Moments`}
        >
          <span className="grid h-12 w-12 place-items-center rounded-full bg-card">
            {momentShare}%
          </span>
        </div>

        <div className="min-w-0">
          <h2 className="font-display text-lg font-bold tracking-wide">
            This week’s balance
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            {formatHours(balance.week.task_hours)}h planned work · {formatHours(balance.week.moment_hours)}h Moments
          </p>

          <p className="mt-2 text-sm font-medium">
            {balance.week.moments_count > 0
              ? `${balance.week.moments_count} ${balance.week.moments_count === 1 ? "Moment" : "Moments"} logged this week`
              : "0 Moments this week — consider scheduling some rest."}
          </p>
        </div>
      </div>
    </section>
  );
}

export function MonthlyBalanceRecap({ balance }: { balance: BalanceSummary }) {
  const recap = balance.recap;

  return (
    <section
      data-testid="monthly-balance-recap"
      className="rounded-3xl bg-card p-5 craft-shadow sm:p-6"
    >
      <div className="flex items-center gap-2">
        <Sparkles className="h-5 w-5 text-primary" />

        <h2 className="font-display text-lg font-bold tracking-wide">
          Monthly balance recap
        </h2>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <RecapMetric
          label="Completed tasks"
          value={String(recap.completed_tasks)}
        />

        <RecapMetric
          label="Within planned time"
          value={
            recap.within_planned_percent === null
              ? "—"
              : `${recap.within_planned_percent}%`
          }
          detail={
            recap.over_or_under_percent === null
              ? undefined
              : `${recap.over_or_under_percent}% over plan`
          }
        />

        <RecapMetric
          label="Moments logged"
          value={String(recap.moments_count)}
        />

        <RecapMetric
          label="Time Dreamer badges"
          value={String(recap.time_dreamer_badges)}
        />
      </div>
    </section>
  );
}

function RecapMetric({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <div className="flex h-28 flex-col rounded-2xl bg-secondary/70 px-4 py-3 sm:h-32">
      <p className="min-h-12 text-xs leading-4 font-medium text-muted-foreground">
        {label}
      </p>

      <p className="mt-auto font-display text-xl font-bold tracking-wide">
        {value}
      </p>

      <p className="min-h-4 text-xs text-muted-foreground">
        {detail}
      </p>
    </div>
  );
}

export function BalanceNudges({ balance }: { balance: BalanceSummary }) {
  return (
    <div className="space-y-3">
      {balance.nudges.no_moments && (
        <BalanceNudge
          occurrence={`moments-${balance.thresholds.moment_days}-${balance.week.to}`}
          icon={Coffee}
          message={`You haven't logged a Moment in ${balance.thresholds.moment_days} days — want to schedule some downtime?`}
        />
      )}

      {balance.nudges.daily_limit_streak && (
        <BalanceNudge
          occurrence={`daily-limit-${balance.thresholds.daily_limit_streak_days}-${balance.week.to}`}
          icon={Heart}
          message={`You've hit your daily task limit ${balance.thresholds.daily_limit_streak_days} days running — want to schedule some downtime?`}
        />
      )}

      {balance.nudges.recurring_payments.map((payment) => (
        <RecurringPaymentNudge
          key={`${payment.payment_id}-${payment.due_date}`}
          payment={payment}
        />
      ))}

      {balance.nudges.overdue_payments.map((payment) => (
        <OverduePaymentNudge
          key={payment.payment_id}
          payment={payment}
        />
      ))}

      {balance.nudges.weekly_digest && (
        <aside className="flex items-start gap-3 rounded-3xl bg-amber-soft/55 px-5 py-4 craft-shadow">
          <Receipt className="mt-0.5 h-5 w-5 shrink-0" />

          <p className="min-w-0 flex-1 text-sm font-medium">
            Monday check-in: {balance.nudges.weekly_digest.pending_tasks} pending{" "}
            {balance.nudges.weekly_digest.pending_tasks === 1
              ? "task"
              : "tasks"}{" "}
            and {balance.nudges.weekly_digest.overdue_payments} payment
            {balance.nudges.weekly_digest.overdue_payments === 1 ? "" : "s"}{" "}
            overdue.
          </p>

          <Link
            to="/tasks"
            className="shrink-0 rounded-full bg-card px-3 py-1.5 text-xs font-bold"
          >
            Review work
          </Link>
        </aside>
      )}
    </div>
  );
}

function RecurringPaymentNudge({
  payment,
}: {
  payment: BalanceSummary["nudges"]["recurring_payments"][number];
}) {
  return (
    <aside className="flex items-start gap-3 rounded-3xl bg-amber-soft/55 px-5 py-4 craft-shadow">
      <Receipt className="mt-0.5 h-5 w-5 shrink-0" />

      <p className="min-w-0 flex-1 text-sm font-medium">
        {payment.label} is due on {payment.due_date} — log this payment cycle.
      </p>

      <Link
        to="/finances"
        search={{ recurringPaymentId: payment.payment_id, dueDate: payment.due_date, clientId: payment.client_id, taskId: payment.task_id || undefined, label: payment.label, amount: String(payment.amount) }}
        className="shrink-0 rounded-full bg-card px-3 py-1.5 text-xs font-bold"
      >
        Add payment
      </Link>
    </aside>
  );
}

function OverduePaymentNudge({
  payment,
}: {
  payment: BalanceSummary["nudges"]["overdue_payments"][number];
}) {
  return (
    <aside className="flex items-start gap-3 rounded-3xl bg-amber-soft/55 px-5 py-4 craft-shadow">
      <Receipt className="mt-0.5 h-5 w-5 shrink-0" />

      <p className="min-w-0 flex-1 text-sm font-medium">
        {payment.label} has been due for a week — follow up or log the payment.
      </p>

      <Link
        to="/finances"
        search={{ clientId: payment.client_id }}
        className="shrink-0 rounded-full bg-card px-3 py-1.5 text-xs font-bold"
      >
        View payment
      </Link>
    </aside>
  );
}

function BalanceNudge({
  occurrence,
  icon: Icon,
  message,
}: {
  occurrence: string;
  icon: typeof Coffee;
  message: string;
}) {
  const storageKey = `stickly-balance-nudge:${occurrence}`;
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    setDismissed(window.localStorage.getItem(storageKey) === "dismissed");
  }, [storageKey]);

  if (dismissed) return null;

  return (
    <aside
      data-testid="balance-nudge"
      className="flex items-start gap-3 rounded-3xl bg-amber-soft/55 px-5 py-4 craft-shadow"
    >
      <Icon className="mt-0.5 h-5 w-5 shrink-0" />

      <p className="min-w-0 flex-1 text-sm font-medium">
        {message}
      </p>

      <Link
        to="/calendar"
        hash="new-moment"
        className="shrink-0 rounded-full bg-card px-3 py-1.5 text-xs font-bold"
      >
        Add Moment
      </Link>

      <button
        type="button"
        onClick={() => {
          window.localStorage.setItem(storageKey, "dismissed");
          setDismissed(true);
        }}
        className="grid h-7 w-7 shrink-0 place-items-center rounded-full hover:bg-card/60"
        aria-label="Dismiss balance reminder"
      >
        <X className="h-4 w-4" />
      </button>
    </aside>
  );
}
