<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateExpenseRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth()->check();
    }

    public function rules(): array
    {
        return [
            'label' => ['sometimes', 'required', 'string', 'max:255'],
            'amount' => ['sometimes', 'required', 'numeric', 'min:0.01'],
            'date' => ['sometimes', 'required', 'date_format:Y-m-d'],
            'category' => ['sometimes', 'required', 'in:materials,travel,printing,software,other'],
            'expense_status_id' => ['sometimes', 'nullable', 'uuid', 'exists:expense_statuses,id'],
            'billable' => ['sometimes', 'boolean'],
            'markup' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:100'],
            'rebill_paid' => ['sometimes', 'boolean'],
        ];
    }
}
