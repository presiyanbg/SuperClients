<?php

namespace App\Support;

use App\Models\Moment;
use App\Models\Task;
use App\Models\User;
use App\Services\TaskOccurrenceService;
use Carbon\CarbonImmutable;

class CalendarScheduleConflict
{
    public const MESSAGE = 'This time overlaps an existing calendar item.';

    public static function exists(
        User $user,
        string $date,
        float $hour,
        float $duration,
        ?Task $ignoreTask = null,
        ?Moment $ignoreMoment = null,
        ?string $ignoreOccurrenceDate = null,
    ): bool {
        $end = $hour + max(5 / 60, $duration);

        $tasks = app(TaskOccurrenceService::class)
            ->between(CarbonImmutable::parse($date), CarbonImmutable::parse($date), true, $user)
            ->filter(function (Task $task) use ($user, $ignoreTask, $ignoreOccurrenceDate): bool {
                if ($task->client?->user_id !== $user->id) {
                    return false;
                }
                $seriesId = $task->series_id ?? $task->id;
                $occurrenceDate = $task->occurrence_date ?? null;
                return ! ($ignoreTask && $seriesId === $ignoreTask->id
                    && ($ignoreOccurrenceDate === null || $occurrenceDate === $ignoreOccurrenceDate));
            });

        $moments = Moment::withoutGlobalScope('owned')
            ->where('user_id', $user->id)
            ->whereDate('scheduled_date', $date)
            ->whereNotNull('hour')
            ->when($ignoreMoment, fn ($query) => $query->whereKeyNot($ignoreMoment->getKey()))
            ->get(['hour', 'duration']);

        return $tasks->concat($moments)->contains(function ($item) use ($hour, $end): bool {
            $candidateHour = (float) $item->hour;
            $candidateEnd = $candidateHour + max(5 / 60, (float) ($item->duration ?? 5 / 60));

            return $candidateHour < $end && $candidateEnd > $hour;
        });
    }
}
