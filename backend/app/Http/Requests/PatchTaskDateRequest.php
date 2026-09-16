<?php

namespace App\Http\Requests;

use App\Support\CalendarScheduleConflict;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class PatchTaskDateRequest extends FormRequest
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
            'scheduled_date' => 'required|date_format:Y-m-d',
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $task = $this->route('task');
            if ($task->hour !== null && CalendarScheduleConflict::exists($this->user(), $this->input('scheduled_date'), (float) $task->hour, (float) ($task->duration ?? 1), $task)) {
                $validator->errors()->add('scheduled_date', CalendarScheduleConflict::MESSAGE);
            }
        });
    }
}
