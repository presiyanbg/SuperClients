<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class StatusCrudTest extends TestCase
{
    use RefreshDatabase;

    public function test_client_statuses_can_be_created_and_updated(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $create = $this->postJson('/api/v1/client-statuses', [
            'key' => 'vip',
            'label' => 'VIP',
        ]);

        $create->assertCreated();
        $create->assertJsonPath('data.key', 'vip');
        $create->assertJsonPath('data.label', 'VIP');

        $statusId = $create->json('data.id');

        $update = $this->patchJson('/api/v1/client-statuses/' . $statusId, [
            'label' => 'VIP Client',
        ]);

        $update->assertOk();
        $update->assertJsonPath('data.label', 'VIP Client');

        $delete = $this->deleteJson('/api/v1/client-statuses/' . $statusId);
        $delete->assertNoContent();
    }

    public function test_status_index_endpoints_are_available(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->getJson('/api/v1/client-statuses')->assertOk()->assertJsonStructure([
            'data' => [
                '*' => ['id', 'key', 'label'],
            ],
        ]);

        $this->getJson('/api/v1/job-work-statuses')->assertOk()->assertJsonStructure([
            'data' => [
                '*' => ['id', 'key', 'label'],
            ],
        ]);

        $this->getJson('/api/v1/job-payment-statuses')->assertOk()->assertJsonStructure([
            'data' => [
                '*' => ['id', 'key', 'label'],
            ],
        ]);

        $this->getJson('/api/v1/expense-statuses')->assertOk()->assertJsonStructure([
            'data' => [
                '*' => ['id', 'key', 'label'],
            ],
        ]);
    }
}
