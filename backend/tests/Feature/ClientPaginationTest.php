<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ClientPaginationTest extends TestCase
{
    use RefreshDatabase;

    public function test_clients_endpoint_bounds_unpaged_reads_and_supports_pages(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        Client::factory()->count(101)->create(['user_id' => $user->id]);

        $this->getJson('/api/v1/clients')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 100)
            ->assertJsonPath('meta.total', 101)
            ->assertJsonCount(100, 'data');

        $this->getJson('/api/v1/clients?page=2')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonCount(10, 'data');
    }
}
