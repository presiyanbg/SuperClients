<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreNoteRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'client_id' => ['required', 'uuid', 'exists:clients,id'],
            'task_id' => ['nullable', 'uuid', 'exists:tasks_main,id'],
            'planned_time' => ['nullable', 'numeric', 'min:0', 'max:999.5', 'multiple_of:0.5'],
            'actual_time_choice' => ['nullable', 'numeric', 'min:0', 'max:999.5', 'multiple_of:0.5'],
            'note_text' => ['nullable', 'string', 'max:10000'],
        ];
    }
}
