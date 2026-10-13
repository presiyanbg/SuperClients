<?php

namespace App\Http\Requests;

use App\Enums\TaskStatus;
use App\Models\Client;
use App\Models\Task;
use App\Rules\FiveMinuteTime;
use App\Rules\TaskDuration;
use App\Support\CalendarScheduleConflict;
use App\Support\RecurrenceExpander;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreTaskRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if ($this->has('date') && ! $this->has('scheduled_date')) {
            $this->merge(['scheduled_date' => $this->input('date')]);
        }
    }

    public function authorize(): bool
    {
        $clientId = $this->input('client_id');

        return $this->user() && Client::where('id', $clientId)->where('user_id', $this->user()->id)->exists();
    }

    public function rules(): array
    {
        return [
            'client_id' => ['required', 'uuid', 'exists:clients,id'],
            'task_priority_id' => ['sometimes', 'required', 'uuid', Rule::exists('task_priorities', 'id')->where('user_id', $this->user()?->id)],
            'number' => ['sometimes', 'required', 'integer', 'min:1'],
            'title' => ['required', 'string', 'max:255'],
            'info' => ['nullable', 'string'],
            'status' => ['sometimes', 'required', Rule::enum(TaskStatus::class)],
            'scheduled_date' => ['required', 'date_format:Y-m-d'],
            'due_date' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'hour' => ['nullable', new FiveMinuteTime],
            'duration' => ['sometimes', new TaskDuration((float) ($this->user()?->max_daily_work_hours ?? 8))],
            'recurrence_frequency' => ['sometimes', 'nullable', Rule::in(['daily', 'weekly', 'monthly', 'yearly'])],
            'recurrence_interval' => ['sometimes', 'integer', 'min:1', 'max:365'],
            'recurrence_weekdays' => ['sometimes', 'nullable', 'array', 'max:7'],
            'recurrence_weekdays.*' => ['integer', 'between:1,7', 'distinct'],
            'recurrence_ends_on' => ['sometimes', 'nullable', 'date_format:Y-m-d', 'after_or_equal:scheduled_date'],
            'recurrence_count' => ['sometimes', 'nullable', 'integer', 'min:1'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($validator->errors()->isNotEmpty() || $this->input('hour') === null) {
                return;
            }

            $start = CarbonImmutable::parse($this->input('scheduled_date'));
            $dates = [$start];
            if ($this->filled('recurrence_frequency')) {
                $task = new Task($this->only([
                    'scheduled_date', 'recurrence_frequency', 'recurrence_interval',
                    'recurrence_weekdays', 'recurrence_ends_on', 'recurrence_count',
                ]));
                // Conflict validation is range-bounded like calendar reads, including for never-ending series.
                $through = $this->filled('recurrence_ends_on')
                    ? CarbonImmutable::parse($this->input('recurrence_ends_on'))->min($start->addDays(365))
                    : $start->addDays(365);
                $dates = app(RecurrenceExpander::class)->expand($task, $start, $through);
            }

            foreach ($dates as $date) {
                if (CalendarScheduleConflict::exists(
                    $this->user(),
                    $date->toDateString(),
                    (float) $this->input('hour'),
                    (float) ($this->input('duration') ?? min(1, $this->user()->max_daily_work_hours)),
                )) {
                    $validator->errors()->add('hour', CalendarScheduleConflict::MESSAGE);
                    return;
                }
            }
        });
    }
}
