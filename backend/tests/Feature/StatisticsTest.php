<?php

namespace Tests\Feature;

use App\Enums\PaymentStatus;
use App\Models\Client;
use App\Models\Expense;
use App\Models\Task;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class StatisticsTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_returns_yearly_totals_and_monthly_grouping_for_the_owner(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id, 'created_at' => '2026-01-15']);
        Task::factory()->create(['client_id' => $client->id, 'scheduled_date' => '2026-02-10']);
        Task::factory()->create(['client_id' => $client->id, 'scheduled_date' => '2025-02-10']);

        Payment::create([
            'user_id' => $user->id, 'client_id' => $client->id, 'amount' => 300,
            'label' => 'Paid invoice', 'date' => '2026-02-12', 'status' => PaymentStatus::Paid,
        ]);
        Payment::create([
            'user_id' => $user->id, 'client_id' => $client->id, 'amount' => 99,
            'label' => 'Due invoice', 'date' => '2026-02-14', 'status' => PaymentStatus::Due,
        ]);
        Expense::factory()->create([
            'user_id' => $user->id, 'client_id' => $client->id, 'amount' => 50,
            'date' => '2026-02-15', 'status' => PaymentStatus::Due,
        ]);

        $this->getJson('/api/v1/statistics?year=2026')
            ->assertOk()
            ->assertJsonPath('data.total_clients', 1)
            ->assertJsonPath('data.total_tasks', 1)
            ->assertJsonPath('data.total_payments', 399)
            ->assertJsonPath('data.total_expenses', 50)
            ->assertJsonPath('data.total_revenue', 349)
            ->assertJsonCount(12, 'data.monthly_breakdown')
            ->assertJsonPath('data.monthly_breakdown.1.month', 2)
            ->assertJsonPath('data.monthly_breakdown.1.payments', 399)
            ->assertJsonPath('data.monthly_breakdown.1.expenses', 50)
            ->assertJsonPath('data.monthly_breakdown.1.revenue', 349);
    }

    public function test_it_isolates_statistics_by_user_and_ignores_soft_deleted_records(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $client = Client::factory()->create(['user_id' => $user->id, 'created_at' => '2026-01-01']);
        $deletedClient = Client::factory()->create(['user_id' => $user->id, 'created_at' => '2026-01-01']);
        Expense::factory()->create([
            'user_id' => $user->id,
            'client_id' => $deletedClient->id,
            'amount' => 500,
            'date' => '2026-01-01',
        ]);
        $deletedClient->delete();
        Client::factory()->create(['user_id' => $otherUser->id, 'created_at' => '2026-01-01']);
        Payment::create(['user_id' => $otherUser->id, 'client_id' => $client->id, 'label' => 'Other user', 'amount' => 999, 'date' => '2026-01-01', 'status' => PaymentStatus::Paid]);

        Sanctum::actingAs($user);

        $this->getJson('/api/v1/statistics?year=2026')
            ->assertOk()
            ->assertJsonPath('data.total_clients', 1)
            ->assertJsonPath('data.total_payments', 0)
            ->assertJsonPath('data.total_expenses', 0);
    }
}
