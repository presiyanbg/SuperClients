<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateJobPaymentStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth()->check();
    }

    public function rules(): array
    {
        return [
            'key' => ['sometimes', 'string', 'max:100', 'unique:job_payment_statuses,key,' . $this->route('job_payment_status')->id],
            'label' => ['sometimes', 'string', 'max:255'],
        ];
    }
}
