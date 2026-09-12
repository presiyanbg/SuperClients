<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateTaskWorkStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth()->check();
    }

    public function rules(): array
    {
        return [
            'key' => ['sometimes', 'string', 'max:100', 'unique:task_work_statuses,key,' . $this->route('task_work_status')->id],
            'label' => ['sometimes', 'string', 'max:255'],
        ];
    }
}
