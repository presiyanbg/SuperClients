<?php

namespace App\Support;

use App\Models\Task;
use Carbon\CarbonImmutable;
use InvalidArgumentException;

class RecurrenceExpander
{
    public const MAX_RANGE_DAYS = 366;

    /** @return array<int, CarbonImmutable> */
    public function expand(Task $task, CarbonImmutable $from, CarbonImmutable $to): array
    {
        if ($from->diffInDays($to) > self::MAX_RANGE_DAYS - 1) {
            throw new InvalidArgumentException('Recurrence ranges cannot exceed 366 days.');
        }

        $start = CarbonImmutable::parse($task->scheduled_date)->startOfDay();
        $end = $task->recurrence_ends_on
            ? CarbonImmutable::parse($task->recurrence_ends_on)->startOfDay()
            : null;
        $from = $from->startOfDay()->max($start);
        $to = $to->startOfDay();
        if ($end) {
            $to = $to->min($end);
        }
        if ($from->gt($to)) {
            return [];
        }

        $dates = [];
        for ($date = $from; $date->lte($to); $date = $date->addDay()) {
            $ordinal = $this->occurrenceNumber($task, $start, $date);
            if ($ordinal === null || ($task->recurrence_count && $ordinal > $task->recurrence_count)) {
                continue;
            }
            $dates[] = $date;
        }

        return $dates;
    }

    public function occurrenceNumber(Task $task, CarbonImmutable $start, CarbonImmutable $date): ?int
    {
        $interval = max(1, (int) ($task->recurrence_interval ?: 1));
        $dayDifference = $start->diffInDays($date);

        if ($task->recurrence_frequency === 'daily') {
            return $dayDifference % $interval === 0 ? intdiv($dayDifference, $interval) + 1 : null;
        }

        if ($task->recurrence_frequency === 'weekly') {
            $weekDifference = $start->startOfWeek()->diffInWeeks($date->startOfWeek());
            $weekdays = collect($task->recurrence_weekdays ?: [$start->isoWeekday()])->sort()->values();
            if ($weekDifference % $interval !== 0 || ! $weekdays->contains($date->isoWeekday())) {
                return null;
            }
            $firstWeekCount = $weekdays->filter(fn ($day) => $day >= $start->isoWeekday())->count();
            if ($weekDifference === 0) {
                return $weekdays->filter(fn ($day) => $day >= $start->isoWeekday() && $day <= $date->isoWeekday())->count() ?: null;
            }
            $activeWeek = intdiv($weekDifference, $interval);
            return $firstWeekCount + max(0, $activeWeek - 1) * $weekdays->count()
                + $weekdays->filter(fn ($day) => $day <= $date->isoWeekday())->count();
        }

        if ($task->recurrence_frequency === 'monthly') {
            $monthDifference = ($date->year - $start->year) * 12 + $date->month - $start->month;
            $expectedDay = min($start->day, $date->daysInMonth);
            return $monthDifference % $interval === 0 && $date->day === $expectedDay
                ? intdiv($monthDifference, $interval) + 1
                : null;
        }

        if ($task->recurrence_frequency === 'yearly') {
            $yearDifference = $date->year - $start->year;
            $expectedDay = min($start->day, CarbonImmutable::create($date->year, $start->month, 1)->daysInMonth);
            $expected = CarbonImmutable::create($date->year, $start->month, $expectedDay)->startOfDay();
            return $yearDifference % $interval === 0 && $date->isSameDay($expected)
                ? intdiv($yearDifference, $interval) + 1
                : null;
        }

        return $date->isSameDay($start) ? 1 : null;
    }
}
