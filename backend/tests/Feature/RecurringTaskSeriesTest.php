<?php

namespace Tests\Feature;

use App\Enums\TaskStatus;
use App\Models\Client;
use App\Models\Task;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class RecurringTaskSeriesTest extends TestCase
{
    use RefreshDatabase;

    public function test_calendar_returns_stable_virtual_ids_and_occurrence_exceptions(): void
    {
        $user = User::factory()->create();
        $client = Client::factory()->create(['user_id' => $user->id]);
        $task = Task::factory()->create([
            'client_id' => $client->id,
            'title' => 'Stand-up',
            'scheduled_date' => '2026-10-12',
            'due_date' => '2026-10-31',
            'hour' => 9,
            'duration' => 0.5,
            'recurrence_frequency' => 'weekly',
            'recurrence_interval' => 1,
            'recurrence_weekdays' => [1, 3, 5],
            'recurrence_ends_on' => '2026-10-31',
        ]);

        $initial = $this->actingAs($user)->getJson('/api/v1/tasks/calendar?from=2026-10-12&to=2026-10-18')
            ->assertOk()
            ->assertJsonCount(3, 'data');
        $occurrenceId = $task->id.':2026-10-14';
        $this->assertSame($occurrenceId, $initial->json('data.1.id'));

        $this->patchJson("/api/v1/tasks/{$task->id}/occurrences/2026-10-14", [
            'scope' => 'occurrence',
            'scheduled_date' => '2026-10-15',
            'hour' => 10,
            'duration' => 1.25,
            'status' => TaskStatus::Done->value,
        ])->assertOk()
            ->assertJsonPath('data.id', $occurrenceId)
            ->assertJsonPath('data.scheduledDate', '2026-10-15')
            ->assertJsonPath('data.status', TaskStatus::Done->value);

        $this->getJson('/api/v1/tasks/calendar?from=2026-10-12&to=2026-10-18')
            ->assertOk()
            ->assertJsonPath('data.1.id', $occurrenceId)
            ->assertJsonPath('data.1.duration', 1.25);
        $this->assertDatabaseCount('tasks_main', 1);
        $this->assertDatabaseCount('task_occurrence_exceptions', 1);
    }

    public function test_delete_scopes_do_not_materialize_rows(): void
    {
        $user = User::factory()->create();
        $client = Client::factory()->create(['user_id' => $user->id]);
        $task = Task::factory()->create([
            'client_id' => $client->id,
            'scheduled_date' => '2026-10-01',
            'recurrence_frequency' => 'daily',
            'recurrence_interval' => 1,
            'recurrence_ends_on' => '2026-10-10',
        ]);

        $this->actingAs($user)->deleteJson("/api/v1/tasks/{$task->id}/occurrences/2026-10-03", [
            'scope' => 'occurrence',
        ])->assertNoContent();
        $this->getJson('/api/v1/tasks/calendar?from=2026-10-01&to=2026-10-04')
            ->assertOk()->assertJsonCount(3, 'data');

        $this->deleteJson("/api/v1/tasks/{$task->id}/occurrences/2026-10-06", [
            'scope' => 'following',
        ])->assertNoContent();
        $this->assertDatabaseHas('tasks_main', [
            'id' => $task->id,
            'recurrence_ends_on' => '2026-10-05 00:00:00',
        ]);
        $this->assertDatabaseCount('tasks_main', 1);
    }

    public function test_occurrence_can_be_moved_out_of_a_range_or_skipped(): void
    {
        $user = User::factory()->create();
        $client = Client::factory()->create(['user_id' => $user->id]);
        $task = Task::factory()->create([
            'client_id' => $client->id,
            'scheduled_date' => '2026-10-01',
            'hour' => 9,
            'duration' => 0.5,
            'recurrence_frequency' => 'daily',
            'recurrence_interval' => 1,
        ]);

        $this->actingAs($user)->patchJson("/api/v1/tasks/{$task->id}/occurrences/2026-10-02", [
            'scope' => 'occurrence',
            'scheduled_date' => '2026-11-02',
            'hour' => 10,
        ])->assertOk();
        $this->patchJson("/api/v1/tasks/{$task->id}/occurrences/2026-10-03", [
            'scope' => 'occurrence',
            'is_skipped' => true,
        ])->assertNoContent();

        $this->getJson('/api/v1/tasks/calendar?from=2026-10-01&to=2026-10-03')
            ->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/v1/tasks/calendar?from=2026-11-02&to=2026-11-02')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonFragment(['id' => $task->id.':2026-10-02', 'scheduledDate' => '2026-11-02']);
    }

    public function test_all_scope_updates_and_deletes_the_series_record(): void
    {
        $user = User::factory()->create();
        $client = Client::factory()->create(['user_id' => $user->id]);
        $task = Task::factory()->create([
            'client_id' => $client->id,
            'title' => 'Original',
            'scheduled_date' => '2026-10-01',
            'recurrence_frequency' => 'daily',
        ]);

        $this->actingAs($user)->patchJson("/api/v1/tasks/{$task->id}/occurrences/2026-10-02", [
            'scope' => 'all',
            'title' => 'Changed',
        ])->assertOk();
        $this->assertDatabaseHas('tasks_main', ['id' => $task->id, 'title' => 'Changed']);

        $this->deleteJson("/api/v1/tasks/{$task->id}/occurrences/2026-10-02", [
            'scope' => 'all',
        ])->assertNoContent();
        $this->assertSoftDeleted('tasks_main', ['id' => $task->id]);
    }

    public function test_completed_occurrence_note_flows_to_notebook_balance_and_time_dreamer(): void
    {
        CarbonImmutable::setTestNow('2026-10-13 12:00:00');
        $user = User::factory()->create();
        $client = Client::factory()->create(['user_id' => $user->id]);
        $task = Task::factory()->create([
            'client_id' => $client->id,
            'scheduled_date' => '2026-10-13',
            'duration' => 1,
            'recurrence_frequency' => 'daily',
        ]);

        $this->actingAs($user)->patchJson("/api/v1/tasks/{$task->id}/occurrences/2026-10-13", [
            'scope' => 'occurrence',
            'status' => TaskStatus::Done->value,
        ])->assertOk();
        $this->postJson('/api/v1/notes', [
            'client_id' => $client->id,
            'task_id' => $task->id,
            'task_occurrence_date' => '2026-10-13',
            'actual_time_choice' => 1.25,
            'note_text' => 'Occurrence reflection',
        ])->assertCreated()->assertJsonPath('data.taskOccurrenceDate', '2026-10-13');

        $this->getJson('/api/v1/notes')->assertOk()
            ->assertJsonFragment(['noteText' => 'Occurrence reflection', 'taskOccurrenceDate' => '2026-10-13']);
        $this->getJson("/api/v1/clients/{$client->id}")->assertOk()
            ->assertJsonPath('data.timeDreamer', true);
        $this->getJson('/api/v1/balance')->assertOk()
            ->assertJsonPath('data.recap.completed_tasks', 1)
            ->assertJsonPath('data.recap.timed_tasks', 1);
        CarbonImmutable::setTestNow();
    }

    public function test_calendar_range_is_bounded(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user)->getJson('/api/v1/tasks/calendar?from=2026-01-01&to=2027-01-02')
            ->assertUnprocessable()
            ->assertJsonValidationErrors('to');
    }

    public function test_edit_following_splits_a_series_without_materializing_occurrences(): void
    {
        $user = User::factory()->create();
        $client = Client::factory()->create(['user_id' => $user->id]);
        $task = Task::factory()->create([
            'client_id' => $client->id,
            'title' => 'Original',
            'scheduled_date' => '2026-10-01',
            'recurrence_frequency' => 'daily',
            'recurrence_interval' => 1,
            'recurrence_ends_on' => '2026-10-10',
        ]);

        $response = $this->actingAs($user)->patchJson(
            "/api/v1/tasks/{$task->id}/occurrences/2026-10-05",
            ['scope' => 'following', 'title' => 'Changed'],
        )->assertOk()->assertJsonPath('data.title', 'Changed');

        $this->assertDatabaseHas('tasks_main', [
            'id' => $task->id,
            'recurrence_ends_on' => '2026-10-04 00:00:00',
        ]);
        $this->assertDatabaseHas('tasks_main', [
            'id' => $response->json('data.id'),
            'scheduled_date' => '2026-10-05 00:00:00',
            'recurrence_ends_on' => '2026-10-10 00:00:00',
        ]);
        $this->assertDatabaseCount('tasks_main', 2);
    }

    public function test_repeat_settings_can_be_updated_for_all_occurrences(): void
    {
        $user = User::factory()->create();
        $client = Client::factory()->create(['user_id' => $user->id]);
        $task = Task::factory()->create([
            'client_id' => $client->id,
            'scheduled_date' => '2026-10-01',
            'recurrence_frequency' => 'daily',
            'recurrence_interval' => 1,
            'recurrence_ends_on' => '2026-10-10',
        ]);

        $this->actingAs($user)->patchJson(
            "/api/v1/tasks/{$task->id}/occurrences/2026-10-05",
            [
                'scope' => 'all',
                'recurrence_frequency' => 'weekly',
                'recurrence_interval' => 1,
                'recurrence_weekdays' => [1, 2, 3, 4, 5],
                'recurrence_ends_on' => null,
                'recurrence_count' => 12,
            ],
        )->assertOk();

        $this->assertDatabaseHas('tasks_main', [
            'id' => $task->id,
            'recurrence_frequency' => 'weekly',
            'recurrence_interval' => 1,
            'recurrence_ends_on' => null,
            'recurrence_count' => 12,
        ]);
        $this->assertSame([1, 2, 3, 4, 5], $task->fresh()->recurrence_weekdays);
    }

    public function test_repeat_settings_cannot_be_changed_for_one_occurrence(): void
    {
        $user = User::factory()->create();
        $client = Client::factory()->create(['user_id' => $user->id]);
        $task = Task::factory()->create([
            'client_id' => $client->id,
            'scheduled_date' => '2026-10-01',
            'recurrence_frequency' => 'daily',
            'recurrence_interval' => 1,
        ]);

        $this->actingAs($user)->patchJson(
            "/api/v1/tasks/{$task->id}/occurrences/2026-10-05",
            [
                'scope' => 'occurrence',
                'recurrence_frequency' => 'monthly',
            ],
        )->assertUnprocessable()->assertJsonValidationErrors('recurrence_frequency');
    }

    public function test_occurrence_routes_are_tenant_scoped(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $client = Client::factory()->create(['user_id' => $owner->id]);
        $task = Task::factory()->create([
            'client_id' => $client->id,
            'scheduled_date' => '2026-10-01',
            'recurrence_frequency' => 'daily',
            'recurrence_interval' => 1,
        ]);

        $this->actingAs($other)->patchJson(
            "/api/v1/tasks/{$task->id}/occurrences/2026-10-01",
            ['scope' => 'occurrence', 'title' => 'Intrusion'],
        )->assertNotFound();
    }

    public function test_calendar_query_count_does_not_grow_with_series_count(): void
    {
        $user = User::factory()->create();
        $client = Client::factory()->create(['user_id' => $user->id]);
        Task::factory()->count(40)->create([
            'client_id' => $client->id,
            'scheduled_date' => '2026-10-01',
            'hour' => 9,
            'recurrence_frequency' => 'daily',
            'recurrence_interval' => 1,
            'recurrence_ends_on' => '2026-10-07',
        ]);

        DB::flushQueryLog();
        DB::enableQueryLog();
        $this->actingAs($user)->getJson('/api/v1/tasks/calendar?from=2026-10-01&to=2026-10-07')
            ->assertOk()->assertJsonCount(280, 'data');
        $this->assertLessThanOrEqual(8, count(DB::getQueryLog()));
    }
}
