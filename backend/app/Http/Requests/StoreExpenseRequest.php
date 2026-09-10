<?php

namespace App\Http\Requests;

use App\Enums\PaymentStatus;
use App\Models\Job;
use App\Models\ExpenseCategory;
use Illuminate\Foundation\Http\FormRequest;

class StoreExpenseRequest extends FormRequest
{
    public function authorize(): bool
    {
        $jobId = $this->input('job_id');
        return $this->user() && Job::where('id', $jobId)->whereHas('client', function ($q) {
            $q->where('user_id', $this->user()->id);
        })->exists();
    }

    public function rules(): array
    {
        return [
            'job_id' => 'required|uuid|exists:jobs_main,id',
            'label' => 'required|string|max:255',
            'amount' => 'required|numeric|min:0.01',
            'date' => 'required|date_format:Y-m-d',
            'category' => ['required', 'string', 'max:255', function (string $attribute, mixed $value, \Closure $fail) {
                if (! ExpenseCategory::where('name', $value)->exists()) {
                    $fail('The selected category is invalid.');
                }
            }],
            'status' => ['sometimes', 'required', \Illuminate\Validation\Rule::enum(PaymentStatus::class)],
        ];
    }
}
