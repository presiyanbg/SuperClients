<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Task;
use App\Models\User;
use App\Models\Payment;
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

    public function test_csv_export_respects_tenant_and_date_filters(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id, 'name' => 'Export Client']);
        Payment::withoutGlobalScopes()->create(['user_id' => $user->id, 'client_id' => $client->id, 'label' => 'Included', 'amount' => 10, 'date' => '2026-09-02', 'status' => 'paid']);
        Payment::withoutGlobalScopes()->create(['user_id' => $user->id, 'client_id' => $client->id, 'label' => 'Excluded', 'amount' => 20, 'date' => '2026-10-02', 'status' => 'paid']);

        $response = $this->get('/api/v1/payments/export?from=2026-09-01&to=2026-09-30')
            ->assertOk();
        $this->assertStringContainsString('2026-09-02', $response->streamedContent());
        $this->assertStringNotContainsString('2026-10-02', $response->streamedContent());
    }
}
