<?php

namespace App\Http\Requests;

use App\Enums\PaymentStatus;
use App\Models\Client;
use App\Models\Task;
use App\Models\Payment;
use App\Rules\TaskOccurrenceDate;
use Illuminate\Foundation\Http\FormRequest;

class StorePaymentRequest extends FormRequest
{
    public function authorize(): bool
    {
        if (! $this->user()) {
            return false;
        }

        $client = Client::find($this->input('client_id'));
        if (! $client || $client->user_id !== $this->user()->id) {
            return false;
        }

        if ($this->filled('recurring_payment_id') && ! Payment::withoutGlobalScopes()
            ->whereKey($this->input('recurring_payment_id'))
            ->where('user_id', $this->user()->id)
            ->exists()) {
            return false;
        }

        return ! $this->filled('task_id') || Task::where('id', $this->input('task_id'))
            ->where('client_id', $client->id)
            ->exists();
    }

    public function rules(): array
    {
        return [
            'client_id' => ['required', 'uuid', 'exists:clients,id'],
            'task_id' => ['nullable', 'uuid', 'exists:tasks_main,id'],
            'task_occurrence_date' => ['nullable', 'date_format:Y-m-d', new TaskOccurrenceDate($this->input('task_id'))],
            'label' => ['required', 'string', 'max:255'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'date' => ['nullable', 'date_format:Y-m-d'],
            'status' => ['sometimes', 'required', \Illuminate\Validation\Rule::enum(PaymentStatus::class)],
            'notes' => ['nullable', 'string'],
            'is_recurring' => ['sometimes', 'boolean'],
            'recurrence_frequency' => ['nullable', 'required_if:is_recurring,true', 'in:weekly,biweekly,monthly'],
            'recurrence_ends_at' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:date'],
            'recurring_payment_id' => ['nullable', 'uuid', 'exists:payments,id'],
        ];
    }
}
