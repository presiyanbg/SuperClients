<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreJobRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth()->check();
    }

    public function rules(): array
    {
        return [
            'client_id' => ['required', 'uuid', 'exists:clients,id'],
            'number' => ['required', 'integer', 'min:1'],
            'title' => ['required', 'string', 'max:255'],
            'info' => ['nullable', 'string'],
            'payment_status_id' => ['nullable', 'uuid', 'exists:job_payment_statuses,id'],
            'work_status_id' => ['nullable', 'uuid', 'exists:job_work_statuses,id'],
            'revenue' => ['nullable', 'numeric', 'min:0'],
            'expenses' => ['nullable', 'numeric', 'min:0'],
            'date' => ['required', 'date_format:Y-m-d'],
            'hour' => ['nullable', 'integer', 'min:0', 'max:23'],
            'duration' => ['nullable', 'integer', 'min:0'],
        ];
    }
}
