<?php

namespace App\Services;

use App\Enums\TaskStatus;
use App\Models\Moment;
use App\Models\Note;
use App\Models\Task;
use App\Models\User;
use Carbon\CarbonImmutable;

class UserBalanceService
{
    // Kept here so the in-app copy and deterministic backend rule share one source of truth.
    public const MOMENT_NUDGE_DAYS = 5;
    public const DAILY_LIMIT_STREAK_DAYS = 5;

    public function forUser(User $user): array
    {
        $today = CarbonImmutable::today();
        $weekStart = $today->startOfWeek(); // ISO weeks: Monday through Sunday, matching the calendar endpoint.
        $weekEnd = $weekStart->endOfWeek();
        $monthStart = $today->startOfMonth();
        $monthEnd = $today->endOfMonth();

        $weeklyTasks = $this->scheduledTaskHours($weekStart, $weekEnd);
        $weeklyMoments = (float) Moment::query()
            ->whereBetween('scheduled_date', [$weekStart->toDateString(), $weekEnd->toDateString()])
            ->sum('duration');
        $momentsThisWeek = Moment::query()
            ->whereBetween('scheduled_date', [$weekStart->toDateString(), $weekEnd->toDateString()])
            ->count();

        $completed = Task::query()
            // A client archive is a group archive, so balance reports active work only.
            ->whereHas('client')
            ->where('status', TaskStatus::Done->value)
            ->whereBetween('completed_at', [$monthStart, $monthEnd])
            ->get(['id']);
        $completedIds = $completed->pluck('id');
        $timedNotes = Note::query()
            ->whereIn('task_id', $completedIds)
            ->whereNotNull('planned_time')
            ->whereNotNull('actual_time_choice')
            ->get(['task_id', 'planned_time', 'actual_time_choice']);
        $timedTasks = $timedNotes->pluck('task_id')->unique()->count();
        $withinPlanned = $timedNotes
            ->filter(fn (Note $note) => $note->actual_time_choice <= $note->planned_time)
            ->pluck('task_id')->unique()->count();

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
                'time_dreamer_badges' => $this->timeDreamerBadgesForMonth($completedIds),
            ],
            'nudges' => [
                'no_moments' => $this->hasNoRecentMoment($user, $today),
                'daily_limit_streak' => $this->hasDailyLimitStreak($user, $today),
                'recurring_payments' => app(RecurringPaymentReminderService::class)->dueForUser($user, $today)->all(),
            ],
            'thresholds' => [
                'moment_days' => self::MOMENT_NUDGE_DAYS,
                'daily_limit_streak_days' => self::DAILY_LIMIT_STREAK_DAYS,
                'recurring_payment_days' => config('finance.recurring_reminder_days'),
            ],
        ];
    }

    private function scheduledTaskHours(CarbonImmutable $from, CarbonImmutable $to): float
    {
        $query = Task::query()
            ->whereHas('client')
            ->whereNotNull('hour')
            ->when(
                $from->isSameDay($to),
                fn ($query) => $query->whereDate('scheduled_date', $from->toDateString()),
                fn ($query) => $query->whereBetween('scheduled_date', [$from->toDateString(), $to->toDateString()]),
            );

        return (float) $query->sum('duration');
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
            if ($this->scheduledTaskHours($day, $day) < $user->max_daily_work_hours) {
                return false;
            }
        }

        return true;
    }

    private function timeDreamerBadgesForMonth($completedIds): int
    {
        if ($completedIds->isEmpty()) {
            return 0;
        }

        return Note::query()
            ->whereIn('task_id', $completedIds)
            ->whereNotNull('planned_time')
            ->whereNotNull('actual_time_choice')
            ->get(['client_id', 'planned_time', 'actual_time_choice'])
            ->groupBy('client_id')
            ->filter(function ($notes): bool {
                return $notes->filter(
                    fn (Note $note) => $note->actual_time_choice > $note->planned_time,
                )->count() / $notes->count() > 0.5;
            })
            ->count();
    }
}
