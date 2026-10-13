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

    public function test_tasks_and_moments_accept_five_minute_start_times(): void
    {
        $this->seed(StatusLookupSeeder::class);
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id]);

        $taskId = $this->postJson('/api/v1/tasks', [
            'client_id' => $client->id,
            'title' => 'Five-minute task',
            'scheduled_date' => '2026-09-16',
            'hour' => 8 + 5 / 60,
            'duration' => 5 / 60,
        ])->assertCreated()->json('data.id');
        $momentId = $this->postJson('/api/v1/moments', [
            'title' => 'Five-minute moment',
            'scheduled_date' => '2026-09-16',
            'hour' => 9 + 10 / 60,
            'duration' => 0.5,
        ])->assertCreated()->json('data.id');

        $this->assertEqualsWithDelta(8 + 5 / 60, Task::findOrFail($taskId)->hour, 0.001);
        $this->assertEqualsWithDelta(9 + 10 / 60, Moment::findOrFail($momentId)->hour, 0.001);

        $this->postJson('/api/v1/moments', [
            'title' => 'Invalid increment',
            'scheduled_date' => '2026-09-16',
            'hour' => 10 + 7 / 60,
            'duration' => 0.5,
        ])->assertUnprocessable()->assertJsonValidationErrors('hour');
    }

    public function test_legacy_quantity_task_creation_is_rejected(): void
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
        ])->assertStatus(405);

        $this->assertDatabaseCount('tasks_main', 0);
    }

    public function test_repeating_task_creation_rejects_an_overlap_on_any_occurrence(): void
    {
        $this->seed(StatusLookupSeeder::class);
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id]);
        Task::factory()->create([
            'client_id' => $client->id,
            'scheduled_date' => '2026-10-14',
            'hour' => 9,
            'duration' => 1,
        ]);

        $this->postJson('/api/v1/tasks', [
            'client_id' => $client->id,
            'title' => 'Daily task',
            'recurrence_frequency' => 'daily',
            'recurrence_interval' => 1,
            'recurrence_ends_on' => '2026-10-15',
            'scheduled_date' => '2026-10-13',
            'due_date' => '2026-10-15',
            'hour' => 9.5,
            'duration' => 5 / 60,
        ])->assertUnprocessable()->assertJsonValidationErrors('hour');

        $this->assertDatabaseCount('tasks_main', 1);
    }
}
