<?php

namespace App\Http\Requests;

use App\Enums\TaskStatus;
use App\Models\Client;
use Illuminate\Foundation\Http\FormRequest;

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
            'task_priority_id' => ['sometimes', 'required', 'uuid', \Illuminate\Validation\Rule::exists('task_priorities', 'id')->where('user_id', $this->user()?->id)],
            'number' => ['required', 'integer', 'min:1'],
            'title' => ['required', 'string', 'max:255'],
            'info' => ['nullable', 'string'],
            'status' => ['sometimes', 'required', \Illuminate\Validation\Rule::enum(TaskStatus::class)],
            'scheduled_date' => ['required', 'date_format:Y-m-d'],
            'due_date' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'hour' => ['nullable', 'numeric', 'min:0', 'max:23.5', 'multiple_of:0.5'],
            'duration' => ['nullable', 'numeric', 'min:0.5', 'multiple_of:0.5'],
        ];
    }
}
