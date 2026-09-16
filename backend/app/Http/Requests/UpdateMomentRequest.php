<?php

namespace App\Http\Requests;

use App\Support\CalendarScheduleConflict;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class UpdateMomentRequest extends FormRequest
{
    public function authorize(): bool
    {
        $moment = $this->route('moment');

        return $this->user() && $moment && $moment->user_id === $this->user()->id;
    }

    public function rules(): array
    {
        return [
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'info' => ['sometimes', 'nullable', 'string'],
            'scheduled_date' => ['sometimes', 'required', 'date_format:Y-m-d'],
            'hour' => ['sometimes', 'required', 'numeric', 'min:0', 'max:23.5', 'multiple_of:0.5'],
            'duration' => ['sometimes', 'nullable', 'numeric', 'min:0.5', 'multiple_of:0.5'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $moment = $this->route('moment');
            $date = $this->input('scheduled_date', $moment->scheduled_date->toDateString());
            $hour = (float) $this->input('hour', $moment->hour);
            $duration = (float) $this->input('duration', $moment->duration ?? 1);
            if (CalendarScheduleConflict::exists($this->user(), $date, $hour, $duration, null, $moment)) {
                $validator->errors()->add('hour', CalendarScheduleConflict::MESSAGE);
            }
        });
    }
}
