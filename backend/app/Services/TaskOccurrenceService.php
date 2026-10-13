<?php

namespace App\Services;

use App\Models\Task;
use App\Models\TaskOccurrenceException;
use App\Models\User;
use App\Support\RecurrenceExpander;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;

class TaskOccurrenceService
{
    public function __construct(private readonly RecurrenceExpander $expander)
    {
    }

    public function between(
        CarbonImmutable $from,
        CarbonImmutable $to,
        bool $scheduledOnly = true,
        ?User $user = null,
    ): Collection
    {
        $tasks = Task::withoutGlobalScope('owned')->with(['client', 'priority'])
            ->when($user, fn ($query) => $query->whereHas(
                'client',
                fn ($clients) => $clients->withoutGlobalScope('owned')->where('user_id', $user->id),
            ))
            ->when($scheduledOnly, fn ($query) => $query->whereNotNull('hour'))
            ->where(function ($query) use ($from, $to) {
                $query->where(function ($oneOff) use ($from, $to) {
                    $oneOff->whereNull('recurrence_frequency')
                        ->whereDate('scheduled_date', '>=', $from->toDateString())
                        ->whereDate('scheduled_date', '<=', $to->toDateString());
                })->orWhere(function ($recurring) use ($from, $to) {
                    $recurring->whereNotNull('recurrence_frequency')
                        ->whereDate('scheduled_date', '<=', $to->toDateString())
                        ->where(fn ($end) => $end->whereNull('recurrence_ends_on')->orWhereDate('recurrence_ends_on', '>=', $from->toDateString()));
                })->orWhereHas('occurrenceExceptions', fn ($exceptions) => $exceptions
                    ->whereDate('moved_to_date', '>=', $from->toDateString())
                    ->whereDate('moved_to_date', '<=', $to->toDateString()));
            })
            ->get();

        $exceptions = TaskOccurrenceException::query()
            ->whereIn('task_id', $tasks->pluck('id'))
            ->where(function ($query) use ($from, $to) {
                $query->where(fn ($dates) => $dates
                    ->whereDate('occurrence_date', '>=', $from->toDateString())
                    ->whereDate('occurrence_date', '<=', $to->toDateString()))
                    ->orWhere(fn ($dates) => $dates
                        ->whereDate('moved_to_date', '>=', $from->toDateString())
                        ->whereDate('moved_to_date', '<=', $to->toDateString()));
            })
            ->get()
            ->groupBy('task_id');

        return $tasks->flatMap(function (Task $task) use ($from, $to, $exceptions) {
            if (! $task->recurrence_frequency) {
                return [$task];
            }

            $taskExceptions = $exceptions->get($task->id, collect())->keyBy(
                fn (TaskOccurrenceException $exception) => $exception->occurrence_date->toDateString(),
            );
            $occurrences = collect($this->expander->expand($task, $from, $to))
                ->map(fn (CarbonImmutable $date) => $this->occurrence($task, $date, $taskExceptions->get($date->toDateString())))
                ->filter(fn (?Task $occurrence) => $occurrence
                    && $occurrence->scheduled_date->betweenIncluded($from, $to));

            $movedIn = $exceptions->get($task->id, collect())
                ->filter(fn (TaskOccurrenceException $exception) => $exception->moved_to_date
                    && ! $exception->occurrence_date->betweenIncluded($from, $to)
                    && $exception->moved_to_date->betweenIncluded($from, $to))
                ->map(fn (TaskOccurrenceException $exception) => $this->occurrence(
                    $task,
                    CarbonImmutable::parse($exception->occurrence_date),
                    $exception,
                ))
                ->filter();

            return $occurrences->concat($movedIn);
        })->sortBy(fn (Task $task) => sprintf('%s-%05.2f', $task->scheduled_date->toDateString(), $task->hour ?? 99))->values();
    }

    public function occurrence(Task $series, CarbonImmutable $occurrenceDate, ?TaskOccurrenceException $exception = null): ?Task
    {
        if ($exception?->is_deleted || $exception?->is_skipped) {
            return null;
        }

        $task = $series->replicate();
        $task->setRawAttributes($series->getAttributes());
        $task->setRelation('priority', $series->relationLoaded('priority') ? $series->priority : null);
        $task->setAttribute('series_id', $series->id);
        $task->setAttribute('occurrence_date', $occurrenceDate->toDateString());
        $task->setAttribute('occurrence_id', $series->id.':'.$occurrenceDate->toDateString());
        $task->setAttribute('scheduled_date', $exception?->moved_to_date ?? $occurrenceDate);
        foreach (['hour', 'duration', 'title', 'info', 'due_date', 'status', 'completed_at'] as $attribute) {
            if ($exception && $exception->getAttribute($attribute) !== null) {
                $task->setAttribute($attribute, $exception->getAttribute($attribute));
            }
        }

        return $task;
    }
}
