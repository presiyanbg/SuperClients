<?php

namespace App\Http\Requests;

use App\Support\CalendarScheduleConflict;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class StoreMomentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'info' => ['nullable', 'string'],
            'scheduled_date' => ['required', 'date_format:Y-m-d'],
            'hour' => ['required', 'numeric', 'min:0', 'max:23.5', 'multiple_of:0.5'],
            'duration' => ['nullable', 'numeric', 'min:0.5', 'multiple_of:0.5'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($validator->errors()->isNotEmpty()) {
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
