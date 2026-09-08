<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateExpenseStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth()->check();
    }

    public function rules(): array
    {
        return [
            'key' => ['sometimes', 'string', 'max:100', 'unique:expense_statuses,key,' . $this->route('expense_status')->id],
            'label' => ['sometimes', 'string', 'max:255'],
        ];
    }
}
