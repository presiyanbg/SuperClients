<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Expense;
use App\Models\Job;
use App\Models\User;
use Database\Seeders\StatusLookupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ClientSoftDeleteCascadeTest extends TestCase
{
    use RefreshDatabase;

    public function test_deleting_client_soft_deletes_jobs(): void
    {
        $this->seed(StatusLookupSeeder::class);

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $client = Client::factory()->create(['user_id' => $user->id]);
        $job = Job::factory()->create(['client_id' => $client->id]);
        $expense = Expense::factory()->create([
            'user_id' => $user->id,
            'client_id' => $client->id,
        ]);

        $this->deleteJson("/api/v1/clients/{$client->id}")->assertNoContent();

        $this->assertSoftDeleted('clients', ['id' => $client->id]);
        $this->assertSoftDeleted('jobs_main', ['id' => $job->id]);
        $this->assertSoftDeleted('expenses', ['id' => $expense->id]);
    }
}
