<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreExpenseRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth()->check();
    }

    public function rules(): array
    {
        return [
            'job_id' => ['required', 'uuid', 'exists:jobs_main,id'],
            'label' => ['required', 'string', 'max:255'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'date' => ['required', 'date_format:Y-m-d'],
            'category' => ['required', 'in:materials,travel,printing,software,other'],
            'expense_status_id' => ['nullable', 'uuid', 'exists:expense_statuses,id'],
            'billable' => ['sometimes', 'boolean'],
            'markup' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:100'],
            'rebill_paid' => ['sometimes', 'boolean'],
        ];
    }
}
