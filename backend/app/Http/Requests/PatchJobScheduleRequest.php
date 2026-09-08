<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class PatchJobScheduleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() && $this->route('job')?->client?->user_id === $this->user()->id;
    }

    public function rules(): array
    {
        return [
            'date' => ['required', 'date_format:Y-m-d'],
            'hour' => ['required', 'integer', 'min:0', 'max:23'],
        ];
    }
}
