<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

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
}
