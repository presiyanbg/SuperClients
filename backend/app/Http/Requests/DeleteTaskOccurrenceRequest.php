<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class DeleteTaskOccurrenceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() && $this->route('task')?->client?->user_id === $this->user()->id;
    }

    public function rules(): array
    {
        return ['scope' => ['required', Rule::in(['occurrence', 'following', 'all'])]];
    }
}
