<?php

namespace App\Http\Requests;

use App\Enums\PaymentStatus;
use Illuminate\Foundation\Http\FormRequest;

class UpdatePaymentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() && $this->route('payment')?->client?->user_id === $this->user()->id;
    }

    public function rules(): array
    {
        return [
            'label' => ['sometimes', 'required', 'string', 'max:255'],
            'amount' => ['sometimes', 'required', 'numeric', 'min:0.01'],
            'date' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'status' => ['sometimes', 'required', \Illuminate\Validation\Rule::enum(PaymentStatus::class)],
            'notes' => ['sometimes', 'nullable', 'string'],
            'is_recurring' => ['sometimes', 'boolean'],
            'recurrence_frequency' => ['nullable', 'required_if:is_recurring,true', 'in:weekly,biweekly,monthly'],
            'recurrence_ends_at' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:date'],
        ];
    }
}
