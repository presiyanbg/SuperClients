<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TaskOverworkWarningTest extends TestCase
{
    use RefreshDatabase;

    public function test_creating_a_task_returns_an_overwork_warning_when_daily_hours_are_exceeded(): void
    {
        $user = User::factory()->create(['max_daily_work_hours' => 4]);
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id]);
        Task::factory()->create([
            'client_id' => $client->id,
            'scheduled_date' => '2026-09-14',
            'hour' => 8,
            'duration' => 3,
        ]);

        $this->postJson('/api/v1/tasks', [
            'client_id' => $client->id,
            'number' => 2,
            'title' => 'Overbooked work',
            'scheduled_date' => '2026-09-14',
            'hour' => 12,
            'duration' => 2,
        ])->assertCreated()->assertJsonPath('data.overworkWarning', true);
    }

    public function test_updating_a_task_returns_no_warning_within_the_daily_limit(): void
    {
        $user = User::factory()->create(['max_daily_work_hours' => 4]);
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id]);
        $task = Task::factory()->create([
            'client_id' => $client->id,
            'scheduled_date' => '2026-09-14',
            'hour' => 8,
            'duration' => 2,
        ]);

        $this->patchJson("/api/v1/tasks/{$task->id}", [
            'duration' => 3,
        ])->assertOk()->assertJsonPath('data.overworkWarning', false);
    }
}
