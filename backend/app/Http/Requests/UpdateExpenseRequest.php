<?php

namespace App\Http\Requests;

use App\Enums\PaymentStatus;
use Illuminate\Foundation\Http\FormRequest;

class UpdateExpenseRequest extends FormRequest
{
    public function authorize(): bool
    {
        $expense = $this->route('expense');
        return $this->user() && $expense && $this->user()->id === optional($expense->job->client)->user_id;
    }

    public function rules(): array
    {
        return [
            'label' => ['sometimes', 'required', 'string', 'max:255'],
            'amount' => ['sometimes', 'required', 'numeric', 'min:0.01'],
            'date' => ['sometimes', 'required', 'date_format:Y-m-d'],
            'category' => ['sometimes', 'required', 'in:materials,travel,printing,software,other'],
            'status' => ['sometimes', 'required', \Illuminate\Validation\Rule::enum(PaymentStatus::class)],
            'billable' => ['sometimes', 'boolean'],
            'markup' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:100'],
            'rebill_paid' => ['sometimes', 'boolean'],
        ];
    }
}
