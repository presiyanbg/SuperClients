<?php

namespace App\Http\Requests;

use App\Enums\TaskStatus;
use App\Models\Client;
use App\Support\CalendarScheduleConflict;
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
            'hour' => ['nullable', 'numeric', 'min:0', 'max:23.5', 'multiple_of:0.5'],
            'duration' => ['nullable', 'numeric', 'min:0.5', 'multiple_of:0.5'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($validator->errors()->isNotEmpty() || $this->input('hour') === null) {
                return;
            }

            if (CalendarScheduleConflict::exists(
                $this->user(),
                $this->input('scheduled_date'),
                (float) $this->input('hour'),
                (float) ($this->input('duration') ?? 1),
            )) {
                $validator->errors()->add('hour', CalendarScheduleConflict::MESSAGE);
            }
        });
    }
}
