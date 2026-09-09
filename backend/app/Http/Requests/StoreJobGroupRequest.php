<?php

namespace App\Http\Requests;

use App\Models\Client;
use Illuminate\Foundation\Http\FormRequest;

class StoreJobGroupRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() && Client::where('id', $this->input('client_id'))
            ->where('user_id', $this->user()->id)
            ->exists();
    }

    public function rules(): array
    {
        return [
            'client_id' => ['required', 'uuid', 'exists:clients,id'],
            'title' => ['required', 'string', 'max:255'],
            'quantity' => ['required', 'integer', 'min:2', 'max:100'],
            'info' => ['nullable', 'string'],
            'work_status_id' => ['required', 'uuid', 'exists:job_work_statuses,id'],
            'date' => ['required', 'date_format:Y-m-d'],
            'hour' => ['nullable', 'integer', 'min:0', 'max:23'],
            'duration' => ['nullable', 'integer', 'min:1'],
        ];
    }
}
