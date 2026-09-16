<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Task;
use App\Models\User;
use Database\Seeders\StatusLookupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ExpenseCrudTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_can_create_update_list_and_delete_expense(): void
    {
        $this->seed(StatusLookupSeeder::class);

        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id]);
        $task = Task::factory()->create(['client_id' => $client->id]);

        $create = $this->postJson('/api/v1/expenses', [
            'client_id' => $client->id,
            'task_id' => $task->id,
            'label' => 'Materials',
            'amount' => 80.25,
            'date' => '2026-09-08',
            'category' => 'materials',
        ]);

        $create->assertCreated()->assertJsonPath('data.label', 'Materials');
        $expenseId = $create->json('data.id');

        $this->getJson('/api/v1/expenses')
            ->assertOk()
            ->assertJsonPath('data.0.id', $expenseId);

        $this->patchJson('/api/v1/expenses/' . $expenseId, [
            'label' => 'Updated materials',
        ])->assertOk()->assertJsonPath('data.label', 'Updated materials');

        $this->deleteJson('/api/v1/expenses/' . $expenseId)->assertNoContent();
        $this->assertSoftDeleted('expenses', ['id' => $expenseId]);
    }

    public function test_owner_can_update_an_expense_without_a_task(): void
    {
        $this->seed(StatusLookupSeeder::class);

        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id]);

        $expense = $this->postJson('/api/v1/expenses', [
            'client_id' => $client->id,
            'label' => 'Subscription',
            'amount' => 12.50,
            'date' => '2026-09-08',
            'category' => 'materials',
        ])->assertCreated();

        $this->patchJson('/api/v1/expenses/'.$expense->json('data.id'), [
            'label' => 'Updated subscription',
        ])->assertOk()->assertJsonPath('data.label', 'Updated subscription');
    }
}
