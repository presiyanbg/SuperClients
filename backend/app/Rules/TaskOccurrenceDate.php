<?php

namespace App\Rules;

use App\Models\Task;
use App\Support\RecurrenceExpander;
use Carbon\CarbonImmutable;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class TaskOccurrenceDate implements ValidationRule
{
    public function __construct(private readonly ?string $taskId)
    {
    }

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if ($value === null || ! $this->taskId) {
            return;
        }

        $task = Task::find($this->taskId);
        if (! $task?->recurrence_frequency) {
            $fail('The selected task occurrence is invalid.');
            return;
        }

        $date = CarbonImmutable::parse($value);
        $matches = app(RecurrenceExpander::class)->expand($task, $date, $date);
        if ($matches === []) {
            $fail('The selected task occurrence is invalid.');
        }
    }
}
