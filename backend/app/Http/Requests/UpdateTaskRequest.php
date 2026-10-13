<?php

namespace App\Http\Requests;

use App\Enums\TaskStatus;
use App\Rules\FiveMinuteTime;
use App\Rules\TaskDuration;
use App\Support\CalendarScheduleConflict;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateTaskRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if ($this->has('date') && ! $this->has('scheduled_date')) {
            $this->merge(['scheduled_date' => $this->input('date')]);
        }
    }

    public function authorize(): bool
    {
        $task = $this->route('task');

        return $this->user() && $task && $this->user()->id === optional($task->client)->user_id;
    }

    public function rules(): array
    {
        return [
            'number' => ['sometimes', 'required', 'integer', 'min:1'],
            'task_priority_id' => ['sometimes', 'required', 'uuid', Rule::exists('task_priorities', 'id')->where('user_id', $this->user()?->id)],
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'info' => ['sometimes', 'nullable', 'string'],
            'status' => ['sometimes', 'required', Rule::enum(TaskStatus::class)],
            'scheduled_date' => ['sometimes', 'required', 'date_format:Y-m-d'],
            'due_date' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'hour' => ['sometimes', 'nullable', new FiveMinuteTime],
            'duration' => ['sometimes', new TaskDuration((float) ($this->user()?->max_daily_work_hours ?? 8))],
            'recurrence_frequency' => ['sometimes', 'nullable', Rule::in(['daily', 'weekly', 'monthly', 'yearly'])],
            'recurrence_interval' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:365'],
            'recurrence_weekdays' => ['sometimes', 'nullable', 'array', 'max:7'],
            'recurrence_weekdays.*' => ['integer', 'between:1,7', 'distinct'],
            'recurrence_ends_on' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'recurrence_count' => ['sometimes', 'nullable', 'integer', 'min:1'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $task = $this->route('task');
            $hour = $this->has('hour') ? $this->input('hour') : $task->hour;
            if ($hour === null) {
                return;
            }

            $date = $this->input('scheduled_date', $task->scheduled_date->toDateString());
            $duration = (float) $this->input('duration', $task->duration ?? 1);
            if (CalendarScheduleConflict::exists($this->user(), $date, (float) $hour, $duration, $task)) {
                $validator->errors()->add('hour', CalendarScheduleConflict::MESSAGE);
            }
        });
    }
}
