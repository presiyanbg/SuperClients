<?php

namespace App\Http\Requests;

use App\Enums\PaymentStatus;
use App\Models\Task;
use App\Models\Client;
use App\Models\ExpenseCategory;
use App\Rules\TaskOccurrenceDate;
use Illuminate\Foundation\Http\FormRequest;

class StoreExpenseRequest extends FormRequest
{
    public function authorize(): bool
    {
        $client = Client::where('id', $this->input('client_id'))
            ->where('user_id', $this->user()?->id)
            ->first();

        if (! $client) {
            return false;
        }

        return ! $this->filled('task_id') || Task::where('id', $this->input('task_id'))
            ->where('client_id', $client->id)
            ->exists();
    }

    public function rules(): array
    {
        return [
            'client_id' => 'required|uuid|exists:clients,id',
            'task_id' => 'nullable|uuid|exists:tasks_main,id',
            'task_occurrence_date' => ['nullable', 'date_format:Y-m-d', new TaskOccurrenceDate($this->input('task_id'))],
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
