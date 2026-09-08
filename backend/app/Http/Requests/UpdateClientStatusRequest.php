<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateClientStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth()->check();
    }

    public function rules(): array
    {
        return [
            'key' => ['sometimes', 'string', 'max:100', 'unique:client_statuses,key,' . $this->route('client_status')->id],
            'label' => ['sometimes', 'string', 'max:255'],
        ];
    }
}
