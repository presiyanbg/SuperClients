<?php

namespace Tests\Feature;

use App\Enums\TaskStatus;
use App\Models\Client;
use App\Models\Note;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

class RecurringTaskMigrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_legacy_series_collapse_and_rollback_preserve_occurrence_state_and_links(): void
    {
        $migration = require database_path('migrations/2026_10_13_000002_create_recurring_task_series.php');
        $migration->down();
        $schemaIsCurrent = false;

        try {
            $user = User::factory()->create();
            $client = Client::factory()->create(['user_id' => $user->id]);
            $groupId = (string) Str::uuid();
            DB::table('task_groups')->insert([
                'id' => $groupId,
                'client_id' => $client->id,
                'title' => 'Daily review',
                'quantity' => 3,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            $tasks = collect([
                ['date' => '2026-10-12', 'title' => 'Daily review 01', 'status' => TaskStatus::NotStarted],
                ['date' => '2026-10-13', 'title' => 'Edited occurrence', 'status' => TaskStatus::Done],
                ['date' => '2026-10-14', 'title' => 'Daily review 03', 'status' => TaskStatus::NotStarted],
            ])->map(function (array $attributes) use ($client, $groupId): Task {
                $task = Task::factory()->create([
                    'client_id' => $client->id,
                    'title' => $attributes['title'],
                    'status' => $attributes['status'],
                    'scheduled_date' => $attributes['date'],
                    'due_date' => $attributes['date'],
                    'duration' => 1,
                ]);
                DB::table('tasks_main')->where('id', $task->id)->update(['task_group_id' => $groupId]);

                return $task;
            });
            $note = Note::create([
                'client_id' => $client->id,
                'task_id' => $tasks[1]->id,
                'note_text' => 'Preserved reflection',
            ]);

            $migration->up();
            $schemaIsCurrent = true;

            $this->assertDatabaseHas('tasks_main', [
                'id' => $tasks[0]->id,
                'title' => 'Daily review',
                'recurrence_frequency' => 'daily',
                'recurrence_count' => 3,
            ]);
            $this->assertSoftDeleted('tasks_main', ['id' => $tasks[1]->id]);
            $this->assertDatabaseHas('task_occurrence_exceptions', [
                'task_id' => $tasks[0]->id,
                'occurrence_date' => '2026-10-13',
                'title' => 'Edited occurrence',
                'status' => TaskStatus::Done->value,
                'legacy_task_id' => $tasks[1]->id,
            ]);
            $this->assertDatabaseHas('notes', [
                'id' => $note->id,
                'task_id' => $tasks[0]->id,
                'task_occurrence_date' => '2026-10-13',
            ]);

            $migration->down();
            $schemaIsCurrent = false;
            $this->assertDatabaseHas('tasks_main', ['id' => $tasks[1]->id, 'deleted_at' => null]);
            $this->assertDatabaseHas('notes', ['id' => $note->id, 'task_id' => $tasks[1]->id]);
        } finally {
            if (! $schemaIsCurrent) {
                $migration->up();
            }
        }
    }
}
