<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PaymentCrudTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_can_create_update_list_and_delete_payment(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id]);
        $task = Task::factory()->create(['client_id' => $client->id]);

        $create = $this->postJson('/api/v1/payments', [
            'client_id' => $client->id,
            'task_id' => $task->id,
            'label' => 'Deposit',
            'amount' => 250.50,
            'date' => '2026-09-08',
            'paid' => true,
        ]);

        $create->assertCreated()->assertJsonPath('data.label', 'Deposit');
        $paymentId = $create->json('data.id');

        $this->getJson('/api/v1/payments')
            ->assertOk()
            ->assertJsonPath('data.0.id', $paymentId);

        $this->patchJson('/api/v1/payments/' . $paymentId, [
            'label' => 'Final payment',
        ])->assertOk()->assertJsonPath('data.label', 'Final payment');

        $this->deleteJson('/api/v1/payments/' . $paymentId)->assertNoContent();
        $this->assertSoftDeleted('payments', ['id' => $paymentId]);
    }
}
