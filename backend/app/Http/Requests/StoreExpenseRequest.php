<?php

namespace App\Http\Requests;

use App\Enums\PaymentStatus;
use App\Models\Job;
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
            'category' => 'required|in:materials,travel,printing,software,other',
            'status' => ['sometimes', 'required', \Illuminate\Validation\Rule::enum(PaymentStatus::class)],
            'billable' => 'boolean',
            'markup' => 'nullable|integer|min:0|max:100',
            'rebill_paid' => 'boolean',
        ];
    }
}
