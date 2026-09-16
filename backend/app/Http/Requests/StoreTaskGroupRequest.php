<?php

namespace App\Http\Requests;

use App\Enums\TaskStatus;
use App\Models\Client;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreTaskGroupRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if ($this->has('date') && ! $this->has('scheduled_date')) {
            $this->merge(['scheduled_date' => $this->input('date')]);
        }
    }

    public function authorize(): bool
    {
        return $this->user() && Client::where('id', $this->input('client_id'))
            ->where('user_id', $this->user()->id)
            ->exists();
    }

    public function rules(): array
    {
        return [
            'client_id' => ['required', 'uuid', 'exists:clients,id'],
            'task_priority_id' => ['sometimes', 'required', 'uuid', Rule::exists('task_priorities', 'id')->where('user_id', $this->user()?->id)],
            'title' => ['required', 'string', 'max:255'],
            'quantity' => ['required', 'integer', 'min:2', 'max:100'],
            'distribute_due_dates' => ['sometimes', 'boolean'],
            'info' => ['nullable', 'string'],
            'status' => ['sometimes', 'required', Rule::enum(TaskStatus::class)],
            'scheduled_date' => ['required', 'date_format:Y-m-d'],
            'due_date' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'hour' => ['nullable', 'integer', 'min:0', 'max:23'],
            'duration' => ['nullable', 'integer', 'min:1'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($this->input('hour') !== null) {
                $validator->errors()->add('hour', 'Multiple tasks cannot share one calendar time slot. Add them unassigned instead.');
            }
        });
    }
}
