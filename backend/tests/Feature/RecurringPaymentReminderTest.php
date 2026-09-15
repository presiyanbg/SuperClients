<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Payment;
use App\Models\User;
use App\Services\RecurringPaymentReminderService;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RecurringPaymentReminderTest extends TestCase
{
    use RefreshDatabase;

    public function test_due_recurring_payment_is_reminded_and_clears_when_its_cycle_is_logged(): void
    {
        $user = User::factory()->create();
        $client = Client::factory()->create(['user_id' => $user->id]);
        $dueDate = CarbonImmutable::today()->addDays(2);
        $template = Payment::withoutGlobalScopes()->create([
            'user_id' => $user->id, 'client_id' => $client->id, 'label' => 'Retainer',
            'amount' => 100, 'date' => $dueDate->subMonthNoOverflow(), 'is_recurring' => true,
            'recurrence_frequency' => 'monthly', 'status' => 'due',
        ]);

        $reminders = app(RecurringPaymentReminderService::class)->dueForUser($user);
        $this->assertSame([$template->id], $reminders->pluck('payment_id')->all());

        Payment::withoutGlobalScopes()->create([
            'user_id' => $user->id, 'client_id' => $client->id, 'label' => 'Retainer',
            'amount' => 100, 'date' => $dueDate, 'status' => 'paid',
            'recurring_payment_id' => $template->id,
        ]);

        $this->assertCount(0, app(RecurringPaymentReminderService::class)->dueForUser($user));
    }
}
