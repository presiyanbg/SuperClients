<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ArchiveIndexRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'entity_types' => ['nullable', 'array'],
            'entity_types.*' => ['string', Rule::in(['client', 'task', 'expense', 'payment'])],
            'archived_from' => ['nullable', 'date'],
            'archived_to' => ['nullable', 'date', 'after_or_equal:archived_from'],
            'include_active' => ['nullable', 'boolean'],
            'owner_id' => ['nullable', 'integer'],
            'search' => ['nullable', 'string', 'max:255'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }
}
