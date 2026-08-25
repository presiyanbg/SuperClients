<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateJobRequest extends FormRequest
{
    public function authorize(): bool
    {
        $job = $this->route('job');
        return $this->user() && $job && $this->user()->id === optional($job->client)->user_id;
    }

    public function rules(): array
    {
        return [
            'number' => ['sometimes', 'required', 'integer', 'min:1'],
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'info' => ['sometimes', 'nullable', 'string'],
            'payment_status_id' => ['sometimes', 'required', 'uuid', 'exists:job_payment_statuses,id'],
            'work_status_id' => ['sometimes', 'required', 'uuid', 'exists:job_work_statuses,id'],
            'revenue' => ['sometimes', 'nullable', 'numeric', 'min:0'],
            'expenses' => ['sometimes', 'nullable', 'numeric', 'min:0'],
            'date' => ['sometimes', 'required', 'date_format:Y-m-d'],
            'hour' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:23'],
            'duration' => ['sometimes', 'nullable', 'integer', 'min:0'],
        ];
    }
}
