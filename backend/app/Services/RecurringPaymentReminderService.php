<?php

namespace App\Services;

use App\Models\Payment;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;

class RecurringPaymentReminderService
{
    public function dueForUser(User $user, ?CarbonImmutable $today = null): Collection
    {
        $today ??= CarbonImmutable::today();
        $through = $today->addDays(config('finance.recurring_reminder_days'));

        return Payment::withoutGlobalScopes()
            ->where('user_id', $user->id)
            ->where('is_recurring', true)
            ->whereNotNull('date')
            ->with(['client', 'task'])
            ->get()
            ->map(function (Payment $payment) use ($today, $through) {
                $dueDate = $this->nextDueDate($payment, $today);
                if (! $dueDate || $dueDate->gt($through) || $this->hasCycleRecord($payment, $dueDate)) {
                    return null;
                }

                return [
                    'payment_id' => $payment->id,
                    'client_id' => $payment->client_id,
                    'task_id' => $payment->task_id,
                    'label' => $payment->label,
                    'amount' => (float) $payment->amount,
                    'due_date' => $dueDate->toDateString(),
                ];
            })
            ->filter()
            ->values();
    }

    private function nextDueDate(Payment $payment, CarbonImmutable $today): ?CarbonImmutable
    {
        $dueDate = CarbonImmutable::parse($payment->date)->startOfDay();
        $endDate = $payment->recurrence_ends_at ? CarbonImmutable::parse($payment->recurrence_ends_at) : null;
        while ($dueDate->lt($today)) {
            $dueDate = match ($payment->recurrence_frequency) {
                'weekly' => $dueDate->addWeek(),
                'biweekly' => $dueDate->addWeeks(2),
                'monthly' => $dueDate->addMonthNoOverflow(),
                default => null,
            };
            if (! $dueDate) return null;
        }

        return $endDate && $dueDate->gt($endDate) ? null : $dueDate;
    }

    private function hasCycleRecord(Payment $payment, CarbonImmutable $dueDate): bool
    {
        if ($payment->date?->isSameDay($dueDate)) return true;

        return Payment::withoutGlobalScopes()
            ->where('recurring_payment_id', $payment->id)
            ->whereDate('date', $dueDate->toDateString())
            ->exists();
    }
}
