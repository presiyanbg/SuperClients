<?php

namespace App\Http\Requests;

use App\Rules\FiveMinuteTime;
use App\Rules\TaskDuration;
use App\Support\CalendarScheduleConflict;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class PatchTaskScheduleRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if ($this->has('date') && ! $this->has('scheduled_date')) {
            $this->merge(['scheduled_date' => $this->input('date')]);
        }
    }

    public function authorize(): bool
    {
        return $this->user() && $this->route('task')?->client?->user_id === $this->user()->id;
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $task = $this->route('task');
            $hour = (float) $this->input('hour');
            $duration = max(5 / 60, (float) ($this->input('duration') ?? $task->duration ?? 5 / 60));
            if (CalendarScheduleConflict::exists($this->user(), $this->input('scheduled_date'), $hour, $duration, $task)) {
                $validator->errors()->add('hour', CalendarScheduleConflict::MESSAGE);
            }
        });
    }

    public function rules(): array
    {
        return [
            'scheduled_date' => ['required', 'date_format:Y-m-d'],
            'hour' => ['required', new FiveMinuteTime],
            'duration' => ['sometimes', new TaskDuration((float) ($this->user()?->max_daily_work_hours ?? 8))],
            'from_unassigned' => ['sometimes', 'boolean'],
        ];
    }
}
