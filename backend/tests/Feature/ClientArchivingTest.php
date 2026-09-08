<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Payment;
use App\Models\User;
use Database\Seeders\StatusLookupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ClientArchivingTest extends TestCase
{
    use RefreshDatabase;

    public function test_archived_clients_can_be_filtered_and_restored(): void
    {
        $this->seed(StatusLookupSeeder::class);

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $active = Client::factory()->create(['user_id' => $user->id, 'name' => 'Active']);
        $archived = Client::factory()->create(['user_id' => $user->id, 'name' => 'Archived']);
        $payment = Payment::create([
            'client_id' => $archived->id,
            'label' => 'Deposit',
            'amount' => 100,
        ]);
        $archived->delete();

        $this->getJson('/api/v1/clients')
            ->assertOk()
            ->assertJsonPath('data.0.id', $active->id);

        $this->getJson('/api/v1/clients?archived=true')
            ->assertOk()
            ->assertJsonPath('data.0.id', $archived->id);

        $this->postJson('/api/v1/clients/' . $archived->id . '/restore')
            ->assertOk()
            ->assertJsonPath('data.id', $archived->id);

        $this->assertDatabaseHas('clients', [
            'id' => $archived->id,
            'deleted_at' => null,
        ]);
        $this->assertSoftDeleted('payments', ['id' => $payment->id]);
    }
}
