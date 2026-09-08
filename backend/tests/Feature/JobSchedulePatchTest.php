<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Job;
use App\Models\User;
use Database\Seeders\StatusLookupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class JobSchedulePatchTest extends TestCase
{
    use RefreshDatabase;

    public function test_schedule_patch_persists_date_and_hour(): void
    {
        $this->seed(StatusLookupSeeder::class);

        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id]);
        $job = Job::factory()->create([
            'client_id' => $client->id,
            'date' => '2026-09-08',
            'hour' => 9,
        ]);

        $response = $this->patchJson('/api/v1/jobs/' . $job->id . '/schedule', [
            'date' => '2026-09-10',
            'hour' => 14,
        ]);

        $response->assertOk()
            ->assertJsonPath('data.date', '2026-09-10')
            ->assertJsonPath('data.hour', 14);
        $this->assertDatabaseHas('jobs_main', [
            'id' => $job->id,
            'hour' => 14,
        ]);
    }
}
