<?php

namespace App\Http\Requests;

use App\Enums\TaskStatus;
use Illuminate\Foundation\Http\FormRequest;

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
            'task_priority_id' => ['sometimes', 'required', 'uuid', \Illuminate\Validation\Rule::exists('task_priorities', 'id')->where('user_id', $this->user()?->id)],
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'info' => ['sometimes', 'nullable', 'string'],
            'status' => ['sometimes', 'required', \Illuminate\Validation\Rule::enum(TaskStatus::class)],
            'scheduled_date' => ['sometimes', 'required', 'date_format:Y-m-d'],
            'due_date' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'hour' => ['sometimes', 'nullable', 'numeric', 'min:0', 'max:23.5', 'multiple_of:0.5'],
            'duration' => ['sometimes', 'nullable', 'numeric', 'min:0.5', 'multiple_of:0.5'],
        ];
    }
}
