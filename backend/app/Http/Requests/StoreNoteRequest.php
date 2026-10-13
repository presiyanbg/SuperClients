<?php

namespace App\Http\Requests;

use App\Rules\TaskDuration;
use App\Rules\TaskOccurrenceDate;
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
            'task_occurrence_date' => ['nullable', 'date_format:Y-m-d', new TaskOccurrenceDate($this->input('task_id'))],
            'planned_time' => ['nullable', new TaskDuration(999.5, 0)],
            'actual_time_choice' => ['nullable', new TaskDuration(999.5, 0)],
            'note_text' => ['nullable', 'string', 'max:10000'],
        ];
    }
}
