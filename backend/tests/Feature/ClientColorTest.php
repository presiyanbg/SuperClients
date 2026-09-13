<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\ClientStatus;
use App\Models\User;
use Database\Seeders\StatusLookupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ClientColorTest extends TestCase
{
    use RefreshDatabase;

    public function test_client_colours_are_assigned_and_unique_per_user(): void
    {
        $this->seed(StatusLookupSeeder::class);
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $statusId = ClientStatus::where('user_id', $user->id)->firstOrFail()->id;

        $first = $this->postJson('/api/v1/clients', [
            'name' => 'First',
            'client_status_id' => $statusId,
        ])->assertCreated()->json('data');
        $second = $this->postJson('/api/v1/clients', [
            'name' => 'Second',
            'client_status_id' => $statusId,
        ])->assertCreated()->json('data');

        $this->assertSame(0, $first['color']);
        $this->assertSame(1, $second['color']);

        $this->patchJson("/api/v1/clients/{$second['id']}", ['color' => 0])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('color');
    }

    public function test_a_client_can_change_to_an_unused_colour(): void
    {
        $user = User::factory()->create();
        $client = Client::factory()->create(['user_id' => $user->id]);
        Sanctum::actingAs($user);

        $this->patchJson("/api/v1/clients/{$client->id}", ['color' => 12])
            ->assertOk()
            ->assertJsonPath('data.color', 12);
    }
}
