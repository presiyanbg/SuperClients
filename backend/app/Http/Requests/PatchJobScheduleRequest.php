<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class PatchJobScheduleRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if ($this->has('date') && ! $this->has('scheduled_date')) {
            $this->merge(['scheduled_date' => $this->input('date')]);
        }
    }

    public function authorize(): bool
    {
        return $this->user() && $this->route('job')?->client?->user_id === $this->user()->id;
    }

    public function rules(): array
    {
        return [
            'scheduled_date' => ['required', 'date_format:Y-m-d'],
            'hour' => ['required', 'integer', 'min:0', 'max:23'],
        ];
    }
}
