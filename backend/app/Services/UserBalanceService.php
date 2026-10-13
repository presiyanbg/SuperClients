<?php

namespace App\Services;

use App\Enums\TaskStatus;
use App\Models\Moment;
use App\Models\Note;
use App\Models\Payment;
use App\Models\Task;
use App\Models\User;
use Carbon\CarbonImmutable;

class UserBalanceService
{
    // Kept here so the in-app copy and deterministic backend rule share one source of truth.
    public const MOMENT_NUDGE_DAYS = 5;
    public const DAILY_LIMIT_STREAK_DAYS = 5;

    public function __construct(private readonly TaskOccurrenceService $occurrences)
    {
    }

    public function forUser(User $user): array
    {
        $today = CarbonImmutable::today();
        $weekStart = $today->startOfWeek(); // ISO weeks: Monday through Sunday, matching the calendar endpoint.
        $weekEnd = $weekStart->endOfWeek();
        $monthStart = $today->startOfMonth();
        $monthEnd = $today->endOfMonth();

        $weeklyTasks = $this->scheduledTaskHours($user, $weekStart, $weekEnd);
        $weeklyMoments = (float) Moment::query()
            ->whereBetween('scheduled_date', [$weekStart->toDateString(), $weekEnd->toDateString()])
            ->sum('duration');
        $momentsThisWeek = Moment::query()
            ->whereBetween('scheduled_date', [$weekStart->toDateString(), $weekEnd->toDateString()])
            ->count();

        $completed = $this->occurrences->between($monthStart, $monthEnd, false, $user)
            ->filter(fn (Task $task) => $task->status === TaskStatus::Done
                && $task->completed_at?->betweenIncluded($monthStart, $monthEnd));
        $completedIds = $completed->map(fn (Task $task) => $task->series_id ?? $task->id)->unique();
        $timedNotes = Note::query()
            ->whereIn('task_id', $completedIds)
            ->whereNotNull('planned_time')
            ->whereNotNull('actual_time_choice')
            ->get(['task_id', 'task_occurrence_date', 'client_id', 'planned_time', 'actual_time_choice'])
            ->filter(function (Note $note) use ($completed): bool {
                return $completed->contains(function (Task $task) use ($note): bool {
                    return ($task->series_id ?? $task->id) === $note->task_id
                        && ($task->occurrence_date ?? null) === $note->task_occurrence_date?->toDateString();
                });
            });
        $timedTasks = $timedNotes->map(fn (Note $note) => $note->task_id.':'.($note->task_occurrence_date?->toDateString() ?? 'single'))->unique()->count();
        $withinPlanned = $timedNotes
            ->filter(fn (Note $note) => $note->actual_time_choice <= $note->planned_time)
            ->map(fn (Note $note) => $note->task_id.':'.($note->task_occurrence_date?->toDateString() ?? 'single'))->unique()->count();

        $overduePayments = $user->payment_nudges_enabled !== false
            ? $this->overduePayments($user, $today)
            : [];

        return [
            'week' => [
                'from' => $weekStart->toDateString(),
                'to' => $weekEnd->toDateString(),
                'task_hours' => $weeklyTasks,
                'moment_hours' => $weeklyMoments,
                'moments_count' => $momentsThisWeek,
            ],
            'recap' => [
                'month' => $monthStart->format('Y-m'),
                'completed_tasks' => $completed->count(),
                'timed_tasks' => $timedTasks,
                'within_planned_percent' => $timedTasks ? (int) round($withinPlanned / $timedTasks * 100) : null,
                'over_or_under_percent' => $timedTasks ? (int) round(($timedTasks - $withinPlanned) / $timedTasks * 100) : null,
                'moments_count' => Moment::query()
                    ->whereBetween('scheduled_date', [$monthStart->toDateString(), $monthEnd->toDateString()])
                    ->count(),
                // Time Dreamer has no earned_at. Count clients whose month-completed reflections meet its existing rule.
                'time_dreamer_badges' => $this->timeDreamerBadgesForMonth($timedNotes),
            ],
            'nudges' => [
                'no_moments' => $this->hasNoRecentMoment($user, $today),
                'daily_limit_streak' => $this->hasDailyLimitStreak($user, $today),
                'recurring_payments' => $user->payment_nudges_enabled !== false
                    ? app(RecurringPaymentReminderService::class)->dueForUser($user, $today)->all()
                    : [],
                'overdue_payments' => $overduePayments,
                'weekly_digest' => $this->weeklyDigest($user, $today, $overduePayments),
            ],
            'thresholds' => [
                'moment_days' => self::MOMENT_NUDGE_DAYS,
                'daily_limit_streak_days' => self::DAILY_LIMIT_STREAK_DAYS,
                'recurring_payment_days' => config('finance.recurring_reminder_days'),
            ],
        ];
    }

    private function overduePayments(User $user, CarbonImmutable $today): array
    {
        return Payment::query()
            ->where('status', 'due')
            ->whereNotNull('date')
            ->whereDate('date', '<=', $today->subWeek()->toDateString())
            ->orderBy('date')
            ->limit(5)
            ->get(['id', 'client_id', 'label', 'amount', 'date'])
            ->map(fn (Payment $payment) => [
                'payment_id' => $payment->id,
                'client_id' => $payment->client_id,
                'label' => $payment->label,
                'amount' => (float) $payment->amount,
                'due_date' => $payment->date->toDateString(),
            ])
            ->all();
    }

    private function weeklyDigest(User $user, CarbonImmutable $today, array $overduePayments): ?array
    {
        if ($user->weekly_digest_enabled !== true || ! $today->isMonday()) {
            return null;
        }

        return [
            'pending_tasks' => Task::query()
                ->whereHas('client')
                ->where('status', '!=', TaskStatus::Done->value)
                ->count(),
            'overdue_payments' => count($overduePayments),
        ];
    }

    private function scheduledTaskHours(User $user, CarbonImmutable $from, CarbonImmutable $to): float
    {
        return (float) $this->occurrences->between($from, $to, true, $user)->sum('duration');
    }

    private function hasNoRecentMoment(User $user, CarbonImmutable $today): bool
    {
        $cutoff = $today->subDays(self::MOMENT_NUDGE_DAYS);
        $latestMoment = Moment::query()->latest('created_at')->value('created_at');

        return $latestMoment
            ? CarbonImmutable::parse($latestMoment)->lt($cutoff)
            : $user->created_at->lt($cutoff);
    }

    private function hasDailyLimitStreak(User $user, CarbonImmutable $today): bool
    {
        for ($day = $today; $day->gt($today->subDays(self::DAILY_LIMIT_STREAK_DAYS)); $day = $day->subDay()) {
            if ($this->scheduledTaskHours($user, $day, $day) < $user->max_daily_work_hours) {
                return false;
            }
        }

        return true;
    }

    private function timeDreamerBadgesForMonth($timedNotes): int
    {
        if ($timedNotes->isEmpty()) {
            return 0;
        }

        return $timedNotes
            ->groupBy('client_id')
            ->filter(function ($notes): bool {
                return $notes->filter(
                    fn (Note $note) => $note->actual_time_choice > $note->planned_time,
                )->count() / $notes->count() > 0.5;
            })
            ->count();
    }
}
