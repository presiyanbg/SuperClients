<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Moment;
use App\Models\Task;
use App\Models\User;
use Database\Seeders\StatusLookupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CalendarScheduleConflictTest extends TestCase
{
    use RefreshDatabase;

    public function test_task_creation_rejects_a_moment_time_slot(): void
    {
        $this->seed(StatusLookupSeeder::class);
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id]);
        Moment::create([
            'user_id' => $user->id,
            'title' => 'Existing moment',
            'scheduled_date' => '2026-09-16',
            'hour' => 10,
            'duration' => 1,
        ]);

        $this->postJson('/api/v1/tasks', [
            'client_id' => $client->id,
            'title' => 'Conflicting task',
            'scheduled_date' => '2026-09-16',
            'hour' => 10.5,
            'duration' => 1,
        ])->assertUnprocessable()->assertJsonValidationErrors('hour');

        $this->assertDatabaseCount('tasks_main', 0);
    }

    public function test_moment_update_rejects_a_task_time_slot(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id]);
        Task::factory()->create([
            'client_id' => $client->id,
            'scheduled_date' => '2026-09-16',
            'hour' => 9,
            'duration' => 2,
        ]);
        $moment = Moment::create([
            'title' => 'Existing moment',
            'user_id' => $user->id,
            'scheduled_date' => '2026-09-16',
            'hour' => 13,
        ]);

        $this->patchJson("/api/v1/moments/{$moment->id}", [
            'hour' => 10,
        ])->assertUnprocessable()->assertJsonValidationErrors('hour');

        $this->assertDatabaseHas('moments', ['id' => $moment->id, 'hour' => 13]);
    }

    public function test_multiple_task_creation_cannot_schedule_every_task_into_one_slot(): void
    {
        $this->seed(StatusLookupSeeder::class);
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id]);

        $this->postJson('/api/v1/tasks/group', [
            'client_id' => $client->id,
            'title' => 'Bulk task',
            'quantity' => 2,
            'scheduled_date' => '2026-09-16',
            'hour' => 9,
        ])->assertUnprocessable()->assertJsonValidationErrors('hour');

        $this->assertDatabaseCount('tasks_main', 0);
    }
}
