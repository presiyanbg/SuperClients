<?php

namespace Tests\Feature;

use App\Models\Client;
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
        Client::factory()->create([
            'user_id' => $user->id,
            'about' => 'A concise client profile.',
        ]);
        $response = $this->getJson('/api/clients');

        $response->assertOk()
            ->assertHeader('Deprecation', 'true')
            ->assertHeader('Sunset', 'Wed, 16 Sep 2027 00:00:00 GMT')
            ->assertHeader('Link', '</api/v1>; rel="successor-version"');
        $response->assertJsonStructure([
            'data' => [
                '*' => [
                    'id',
                    'name',
                    'email',
                    'phone',
                    'status',
                    'about',
                ],
            ],
        ]);
        $response->assertJsonPath('data.0.about', 'A concise client profile.');
    }

    public function test_tasks_endpoint_returns_calendar_payload(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $response = $this->getJson('/api/tasks');

        $response->assertOk()->assertHeader('Deprecation', 'true');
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

        $response->assertOk()->assertHeader('Deprecation', 'true');
        $response->assertJsonStructure([
            'data' => [
                '*' => [
                    'id',
                    'taskId',
                    'label',
                    'amount',
                    'date',
                    'category',
                ],
            ],
        ]);
    }
}
