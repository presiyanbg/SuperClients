<?php

namespace Tests\Feature;

use App\Models\Task;
use App\Models\User;
use Database\Seeders\StatusLookupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TaskDatePatchTest extends TestCase
{
    use RefreshDatabase;

    public function test_patch_task_date_updates_date_only(): void
    {
        $this->seed(StatusLookupSeeder::class);

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $client = \App\Models\Client::factory()->create(['user_id' => $user->id]);
        $task = Task::factory()->create(['date' => now()->toDateString(), 'client_id' => $client->id]);

        $newDate = now()->addWeek()->toDateString();
        $this->patchJson("/api/v1/tasks/{$task->id}/date", ['date' => $newDate])->assertStatus(200);

        $task->refresh();
        $this->assertEquals($newDate, $task->date->toDateString());
    }
}
