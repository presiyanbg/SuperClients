<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\StatusLookupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;
use Laravel\Sanctum\Sanctum;

class FrontendApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_clients_endpoint_returns_client_payload(): void
    {
        $this->seed(StatusLookupSeeder::class);
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $response = $this->getJson('/api/clients');

        $response->assertOk();
        $response->assertJsonStructure([
            'data' => [
                '*' => [
                    'id',
                    'name',
                    'email',
                    'phone',
                    'status',
                    'notes',
                ],
            ],
        ]);
    }

    public function test_jobs_endpoint_returns_calendar_payload(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $response = $this->getJson('/api/jobs');

        $response->assertOk();
        $response->assertJsonStructure([
            'data' => [
                '*' => [
                    'id',
                    'clientId',
                    'number',
                    'title',
                    'status',
                    'date',
                    'hour',
                    'duration',
                ],
            ],
        ]);
    }

    public function test_expenses_endpoint_returns_expense_payload(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $response = $this->getJson('/api/expenses');

        $response->assertOk();
        $response->assertJsonStructure([
            'data' => [
                '*' => [
                    'id',
                    'jobId',
                    'label',
                    'amount',
                    'date',
                    'category',
                    'billable',
                ],
            ],
        ]);
    }
}
