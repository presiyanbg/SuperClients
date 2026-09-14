<?php

namespace Tests\Feature;

use App\Enums\PaymentStatus;
use App\Models\Client;
use App\Models\Expense;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ClientFinanceDetailsTest extends TestCase
{
    use RefreshDatabase;

    public function test_client_details_include_the_three_newest_payments_and_expenses(): void
    {
        $user = User::factory()->create();
        $client = Client::factory()->create(['user_id' => $user->id]);

        foreach (range(1, 4) as $number) {
            Payment::create([
                'client_id' => $client->id,
                'user_id' => $user->id,
                'label' => "Payment {$number}",
                'amount' => $number * 10,
                'date' => "2026-09-0{$number}",
                'status' => $number === 4 ? PaymentStatus::Paid : PaymentStatus::Due,
            ]);
            Expense::create([
                'client_id' => $client->id,
                'user_id' => $user->id,
                'label' => "Expense {$number}",
                'amount' => $number * 5,
                'date' => "2026-09-0{$number}",
                'category' => 'other',
                'status' => PaymentStatus::Due,
            ]);
        }

        Sanctum::actingAs($user);

        $this->getJson('/api/v1/clients')
            ->assertOk()
            ->assertJsonCount(3, 'data.0.payments')
            ->assertJsonPath('data.0.payments.0.label', 'Payment 4')
            ->assertJsonCount(3, 'data.0.expenses')
            ->assertJsonPath('data.0.expenses.0.label', 'Expense 4');
    }
}
