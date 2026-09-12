<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\ClientStatus;
use App\Models\Expense;
use App\Models\Task;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class StatusCrudTest extends TestCase
{
    use RefreshDatabase;

    public function test_client_statuses_are_owned_reorderable_and_cannot_be_deleted_while_used(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        Sanctum::actingAs($owner);

        $created = $this->postJson('/api/v1/client-statuses', ['name' => 'VIP'])
            ->assertCreated()->assertJsonPath('data.name', 'VIP');
        $id = $created->json('data.id');
        $this->patchJson("/api/v1/client-statuses/{$id}", ['name' => 'Priority', 'sort_order' => 0])
            ->assertOk()->assertJsonPath('data.sortOrder', 0);

        Client::factory()->create(['user_id' => $owner->id, 'client_status_id' => $id]);
        $this->deleteJson("/api/v1/client-statuses/{$id}")->assertUnprocessable();

        Sanctum::actingAs($other);
        $this->getJson('/api/v1/client-statuses')->assertOk()->assertJsonMissing(['id' => $id]);
        $this->patchJson("/api/v1/client-statuses/{$id}", ['name' => 'Nope'])->assertNotFound();
    }

    public function test_fixed_statuses_reject_unknown_values_and_set_timestamps(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $status = ClientStatus::where('user_id', $user->id)->firstOrFail();
        $client = Client::factory()->create(['user_id' => $user->id, 'client_status_id' => $status->id]);
        $task = Task::factory()->create(['client_id' => $client->id]);
        $expense = Expense::factory()->create(['user_id' => $user->id, 'client_id' => $client->id, 'task_id' => $task->id]);
        $payment = Payment::create(['client_id' => $client->id, 'label' => 'Deposit', 'amount' => 10]);

        $this->patchJson("/api/v1/tasks/{$task->id}", ['status' => 'invalid'])->assertUnprocessable();
        $this->patchJson("/api/v1/expenses/{$expense->id}", ['status' => 'invalid'])->assertUnprocessable();
        $this->patchJson("/api/v1/payments/{$payment->id}", ['status' => 'invalid'])->assertUnprocessable();

        $this->patchJson("/api/v1/tasks/{$task->id}", ['status' => 'done'])->assertOk();
        $this->assertNotNull($task->fresh()->completed_at);
        $this->patchJson("/api/v1/tasks/{$task->id}", ['status' => 'in_progress'])->assertOk();
        $this->assertNull($task->fresh()->completed_at);

        foreach ([['expenses', $expense], ['payments', $payment]] as [$route, $model]) {
            $this->patchJson("/api/v1/{$route}/{$model->id}", ['status' => 'paid'])->assertOk();
            $this->assertNotNull($model->fresh()->paid_at);
            $this->patchJson("/api/v1/{$route}/{$model->id}", ['status' => 'due'])->assertOk();
            $this->assertNull($model->fresh()->paid_at);
        }
    }
}
