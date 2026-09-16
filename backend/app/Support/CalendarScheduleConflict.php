<?php

namespace App\Support;

use App\Models\Moment;
use App\Models\Task;
use App\Models\User;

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
    ): bool {
        $end = $hour + max(0.5, $duration);

        $tasks = Task::withoutGlobalScopes()
            ->whereHas('client', fn ($query) => $query->where('user_id', $user->id))
            ->whereDate('scheduled_date', $date)
            ->whereNotNull('hour')
            ->when($ignoreTask, fn ($query) => $query->whereKeyNot($ignoreTask->getKey()))
            ->get(['hour', 'duration']);

        $moments = Moment::withoutGlobalScopes()
            ->where('user_id', $user->id)
            ->whereDate('scheduled_date', $date)
            ->whereNotNull('hour')
            ->when($ignoreMoment, fn ($query) => $query->whereKeyNot($ignoreMoment->getKey()))
            ->get(['hour', 'duration']);

        return $tasks->concat($moments)->contains(function ($item) use ($hour, $end): bool {
            $candidateHour = (float) $item->hour;
            $candidateEnd = $candidateHour + max(0.5, (float) ($item->duration ?? 0.5));

            return $candidateHour < $end && $candidateEnd > $hour;
        });
    }
}
