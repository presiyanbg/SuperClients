<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreJobWorkStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth()->check();
    }

    public function rules(): array
    {
        return [
            'key' => ['required', 'string', 'max:100', 'unique:job_work_statuses,key'],
            'label' => ['required', 'string', 'max:255'],
        ];
    }
}
