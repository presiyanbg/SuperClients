<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreClientRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth()->check();
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'email' => ['nullable', 'email', 'max:255'],
            'client_status_id' => ['required', 'uuid', \Illuminate\Validation\Rule::exists('client_statuses', 'id')->where('user_id', $this->user()?->id)],
            'about' => ['nullable', 'string'],
            'color' => ['nullable', 'integer', 'min:0', \Illuminate\Validation\Rule::unique('clients', 'color')->where('user_id', $this->user()?->id)],
        ];
    }
}
