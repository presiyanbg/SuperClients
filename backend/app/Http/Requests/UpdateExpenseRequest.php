<?php

namespace App\Http\Requests;

use App\Enums\PaymentStatus;
use App\Models\ExpenseCategory;
use Illuminate\Foundation\Http\FormRequest;

class UpdateExpenseRequest extends FormRequest
{
    public function authorize(): bool
    {
        $expense = $this->route('expense');
        return $this->user() && $expense && $this->user()->id === optional($expense->task->client)->user_id;
    }

    public function rules(): array
    {
        return [
            'label' => ['sometimes', 'required', 'string', 'max:255'],
            'amount' => ['sometimes', 'required', 'numeric', 'min:0.01'],
            'date' => ['sometimes', 'required', 'date_format:Y-m-d'],
            'category' => ['sometimes', 'required', 'string', 'max:255', function (string $attribute, mixed $value, \Closure $fail) {
                if (! ExpenseCategory::where('name', $value)->exists()) {
                    $fail('The selected category is invalid.');
                }
            }],
            'status' => ['sometimes', 'required', \Illuminate\Validation\Rule::enum(PaymentStatus::class)],
        ];
    }
}
