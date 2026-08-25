<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\User;
use Database\Seeders\StatusLookupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ClientOwnershipTest extends TestCase
{
    use RefreshDatabase;

    public function test_other_user_cannot_view_client(): void
    {
        $this->seed(StatusLookupSeeder::class);

        $owner = User::factory()->create();
        $other = User::factory()->create();

        $client = Client::factory()->create(['user_id' => $owner->id]);

        Sanctum::actingAs($other);
        // client is hidden by global scope, model binding returns 404
        $this->getJson("/api/v1/clients/{$client->id}")->assertStatus(404);

        Sanctum::actingAs($owner);
        $this->getJson("/api/v1/clients/{$client->id}")->assertStatus(200);
    }
}
