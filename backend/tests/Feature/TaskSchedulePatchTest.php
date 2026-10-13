<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Task;
use App\Models\User;
use Database\Seeders\StatusLookupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TaskSchedulePatchTest extends TestCase
{
    use RefreshDatabase;

    public function test_schedule_patch_persists_date_and_hour(): void
    {
        $this->seed(StatusLookupSeeder::class);

        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id]);
        $task = Task::factory()->create([
            'client_id' => $client->id,
            'date' => '2026-09-08',
            'hour' => 9,
        ]);

        $response = $this->patchJson('/api/v1/tasks/' . $task->id . '/schedule', [
            'date' => '2026-09-10',
            'hour' => 12.5,
        ]);

        $response->assertOk()
            ->assertJsonPath('data.date', '2026-09-10')
            ->assertJsonPath('data.hour', 12.5);
        $this->assertDatabaseHas('tasks_main', [
            'id' => $task->id,
            'hour' => 12.5,
        ]);
    }

    public function test_schedule_patch_starts_an_unassigned_task(): void
    {
        $this->seed(StatusLookupSeeder::class);

        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id]);
        $task = Task::factory()->create([
            'client_id' => $client->id,
            'scheduled_date' => '2026-09-08',
            'hour' => null,
            'status' => 'not_started',
        ]);

        $this->patchJson('/api/v1/tasks/' . $task->id . '/schedule', [
            'scheduled_date' => '2026-09-10',
            'hour' => 12.5,
            'from_unassigned' => true,
        ])->assertOk()
            ->assertJsonPath('data.status', 'in_progress');

        $this->assertDatabaseHas('tasks_main', [
            'id' => $task->id,
            'hour' => 12.5,
            'status' => 'in_progress',
        ]);
    }

    public function test_schedule_patch_rejects_overlapping_tasks(): void
    {
        $this->seed(StatusLookupSeeder::class);

        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id]);
        $task = Task::factory()->create([
            'client_id' => $client->id,
            'scheduled_date' => '2026-09-10',
            'hour' => 9,
            'duration' => 3,
        ]);
        Task::factory()->create([
            'client_id' => $client->id,
            'scheduled_date' => '2026-09-10',
            'hour' => 13,
            'duration' => 1,
        ]);

        $response = $this->patchJson('/api/v1/tasks/' . $task->id . '/schedule', [
            'scheduled_date' => '2026-09-10',
            'hour' => 11,
        ]);

        $response->assertUnprocessable()
            ->assertJsonValidationErrors('hour');
        $this->assertDatabaseHas('tasks_main', [
            'id' => $task->id,
            'hour' => 9,
        ]);
    }

    public function test_schedule_patch_ignores_deleted_calendar_items(): void
    {
        $this->seed(StatusLookupSeeder::class);

        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id]);
        $deletedTask = Task::factory()->create([
            'client_id' => $client->id,
            'scheduled_date' => '2026-09-10',
            'hour' => 12.5,
            'duration' => 1,
        ]);
        $deletedTask->delete();
        $task = Task::factory()->create([
            'client_id' => $client->id,
            'scheduled_date' => '2026-09-10',
            'hour' => null,
            'duration' => 1,
        ]);

        $this->patchJson('/api/v1/tasks/' . $task->id . '/schedule', [
            'scheduled_date' => '2026-09-10',
            'hour' => 12.5,
            'from_unassigned' => true,
        ])->assertOk()
            ->assertJsonPath('data.hour', 12.5);
    }
}
