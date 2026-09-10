<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateExpenseCategoryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth()->check();
    }

    public function rules(): array
    {
        $category = $this->route('expense_category');

        return [
            'name' => ['sometimes', 'required', 'string', 'max:255', Rule::unique('expense_categories')->where('user_id', $this->user()->id)->ignore($category)],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
        ];
    }
}
