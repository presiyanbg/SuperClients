<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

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
}
