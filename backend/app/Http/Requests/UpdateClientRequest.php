<?php

namespace App\Http\Requests;

use App\Models\Client;
use Illuminate\Foundation\Http\FormRequest;

class UpdateClientRequest extends FormRequest
{
    public function authorize(): bool
    {
        $client = $this->route('client');
        return $this->user() && $client instanceof Client && $this->user()->id === $client->user_id;
    }

    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:50'],
            'email' => ['sometimes', 'nullable', 'email', 'max:255'],
            'client_status_id' => ['sometimes', 'required', 'uuid', \Illuminate\Validation\Rule::exists('client_statuses', 'id')->where('user_id', $this->user()?->id)],
            'about' => ['sometimes', 'nullable', 'string'],
            'color' => ['sometimes', 'required', 'integer', 'min:0', \Illuminate\Validation\Rule::unique('clients', 'color')->where('user_id', $this->user()?->id)->ignore($this->route('client')?->id)],
        ];
    }
}
