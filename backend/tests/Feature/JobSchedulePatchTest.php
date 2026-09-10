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
            'hour' => 12.5,
        ]);

        $response->assertOk()
            ->assertJsonPath('data.date', '2026-09-10')
            ->assertJsonPath('data.hour', 12.5);
        $this->assertDatabaseHas('jobs_main', [
            'id' => $job->id,
            'hour' => 12.5,
        ]);
    }

    public function test_schedule_patch_starts_an_unassigned_job(): void
    {
        $this->seed(StatusLookupSeeder::class);

        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id]);
        $job = Job::factory()->create([
            'client_id' => $client->id,
            'scheduled_date' => '2026-09-08',
            'hour' => null,
            'status' => 'not_started',
        ]);

        $this->patchJson('/api/v1/jobs/' . $job->id . '/schedule', [
            'scheduled_date' => '2026-09-10',
            'hour' => 12.5,
            'from_unassigned' => true,
        ])->assertOk()
            ->assertJsonPath('data.status', 'in_progress');

        $this->assertDatabaseHas('jobs_main', [
            'id' => $job->id,
            'hour' => 12.5,
            'status' => 'in_progress',
        ]);
    }

    public function test_schedule_patch_rejects_overlapping_jobs(): void
    {
        $this->seed(StatusLookupSeeder::class);

        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id]);
        $job = Job::factory()->create([
            'client_id' => $client->id,
            'scheduled_date' => '2026-09-10',
            'hour' => 9,
            'duration' => 3,
        ]);
        Job::factory()->create([
            'client_id' => $client->id,
            'scheduled_date' => '2026-09-10',
            'hour' => 13,
            'duration' => 1,
        ]);

        $response = $this->patchJson('/api/v1/jobs/' . $job->id . '/schedule', [
            'scheduled_date' => '2026-09-10',
            'hour' => 11,
        ]);

        $response->assertUnprocessable()
            ->assertJsonValidationErrors('hour');
        $this->assertDatabaseHas('jobs_main', [
            'id' => $job->id,
            'hour' => 9,
        ]);
    }
}
