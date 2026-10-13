<?php

namespace App\Http\Requests;

use App\Enums\TaskStatus;
use App\Rules\FiveMinuteTime;
use App\Rules\TaskDuration;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateTaskOccurrenceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() && $this->route('task')?->client?->user_id === $this->user()->id;
    }

    public function rules(): array
    {
        return [
            'scope' => ['required', Rule::in(['occurrence', 'following', 'all'])],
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
            'is_skipped' => ['sometimes', 'boolean'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($this->boolean('is_skipped') && $this->input('scope') !== 'occurrence') {
                $validator->errors()->add('is_skipped', 'Only one occurrence can be skipped at a time.');
            }

            if ($this->input('scope') === 'occurrence' && $this->hasAny([
                'recurrence_frequency',
                'recurrence_interval',
                'recurrence_weekdays',
                'recurrence_ends_on',
                'recurrence_count',
            ])) {
                $validator->errors()->add('recurrence_frequency', 'Repeat settings can only be changed for this and following occurrences or all occurrences.');
            }
        });
    }
}
