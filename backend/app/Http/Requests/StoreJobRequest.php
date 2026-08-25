<?php

namespace App\Http\Requests;

use App\Models\Client;
use Illuminate\Foundation\Http\FormRequest;

class StoreJobRequest extends FormRequest
{
    public function authorize(): bool
    {
        $clientId = $this->input('client_id');
        return $this->user() && Client::where('id', $clientId)->where('user_id', $this->user()->id)->exists();
    }

    public function rules(): array
    {
        return [
            'client_id' => ['required', 'uuid', 'exists:clients,id'],
            'number' => ['required', 'integer', 'min:1'],
            'title' => ['required', 'string', 'max:255'],
            'info' => ['nullable', 'string'],
            'payment_status_id' => ['required', 'uuid', 'exists:job_payment_statuses,id'],
            'work_status_id' => ['required', 'uuid', 'exists:job_work_statuses,id'],
            'revenue' => ['nullable', 'numeric', 'min:0'],
            'expenses' => ['nullable', 'numeric', 'min:0'],
            'date' => ['required', 'date_format:Y-m-d'],
            'hour' => ['nullable', 'integer', 'min:0', 'max:23'],
            'duration' => ['nullable', 'integer', 'min:0'],
        ];
    }
}
