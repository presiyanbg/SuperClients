<?php

namespace App\Http\Requests;

use App\Enums\PaymentStatus;
use App\Models\Client;
use App\Models\Job;
use Illuminate\Foundation\Http\FormRequest;

class StorePaymentRequest extends FormRequest
{
    public function authorize(): bool
    {
        if (! $this->user()) {
            return false;
        }

        $client = Client::find($this->input('client_id'));
        if (! $client || $client->user_id !== $this->user()->id) {
            return false;
        }

        return ! $this->filled('job_id') || Job::where('id', $this->input('job_id'))
            ->where('client_id', $client->id)
            ->exists();
    }

    public function rules(): array
    {
        return [
            'client_id' => ['required', 'uuid', 'exists:clients,id'],
            'job_id' => ['nullable', 'uuid', 'exists:jobs_main,id'],
            'label' => ['required', 'string', 'max:255'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'date' => ['nullable', 'date_format:Y-m-d'],
            'status' => ['sometimes', 'required', \Illuminate\Validation\Rule::enum(PaymentStatus::class)],
            'notes' => ['nullable', 'string'],
        ];
    }
}
