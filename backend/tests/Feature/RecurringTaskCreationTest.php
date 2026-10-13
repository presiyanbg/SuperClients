<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RecurringTaskCreationTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_creates_one_never_ending_recurring_series_record(): void
    {
        $user = User::factory()->create();
        $client = Client::factory()->create(['user_id' => $user->id]);

        $response = $this->actingAs($user)->postJson('/api/v1/tasks', [
            'client_id' => $client->id,
            'title' => 'Short video',
            'scheduled_date' => '2026-10-13',
            'due_date' => '2026-10-15',
            'duration' => 1,
            'recurrence_frequency' => 'daily',
            'recurrence_interval' => 1,
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.title', 'Short video')
            ->assertJsonPath('data.recurrenceFrequency', 'daily')
            ->assertJsonPath('data.recurrenceEndsOn', null);
        $this->assertDatabaseCount('tasks_main', 1);
        $this->assertDatabaseHas('tasks_main', [
            'title' => 'Short video',
            'recurrence_frequency' => 'daily',
            'recurrence_interval' => 1,
            'recurrence_ends_on' => null,
        ]);
    }

    public function test_repeating_series_can_end_by_date_or_count(): void
    {
        $user = User::factory()->create();
        $client = Client::factory()->create(['user_id' => $user->id]);

        $this->actingAs($user)->postJson('/api/v1/tasks', [
            'client_id' => $client->id,
            'title' => 'Monthly report',
            'scheduled_date' => '2026-09-01',
            'recurrence_frequency' => 'monthly',
            'recurrence_ends_on' => '2026-12-01',
        ])->assertCreated();

        $this->actingAs($user)->postJson('/api/v1/tasks', [
            'client_id' => $client->id,
            'title' => 'Three reports',
            'scheduled_date' => '2026-09-01',
            'recurrence_frequency' => 'monthly',
            'recurrence_count' => 3,
        ])->assertCreated();

        $this->assertDatabaseHas('tasks_main', [
            'title' => 'Monthly report',
            'recurrence_ends_on' => '2026-12-01 00:00:00',
        ]);
        $this->assertDatabaseHas('tasks_main', [
            'title' => 'Three reports',
            'recurrence_count' => 3,
        ]);
    }

    public function test_repeating_tasks_use_the_selected_calendar_pattern(): void
    {
        $user = User::factory()->create();
        $client = Client::factory()->create(['user_id' => $user->id]);
        $cases = [
            ['daily', null, '2026-10-06', '2026-10-08', ['2026-10-06', '2026-10-07', '2026-10-08']],
            ['weekly', [1, 2, 3, 4, 5], '2026-10-02', '2026-10-06', ['2026-10-02', '2026-10-05', '2026-10-06']],
            ['weekly', [3], '2026-10-07', '2026-10-21', ['2026-10-07', '2026-10-14', '2026-10-21']],
            ['monthly', null, '2026-01-31', '2026-04-30', ['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30']],
        ];

        foreach ($cases as $caseIndex => [$frequency, $weekdays, $scheduledDate, $endDate, $expectedDates]) {
            $response = $this->actingAs($user)->postJson('/api/v1/tasks', [
                'client_id' => $client->id,
                'title' => "Recurring task {$caseIndex}",
                'scheduled_date' => $scheduledDate,
                'recurrence_frequency' => $frequency,
                'recurrence_weekdays' => $weekdays,
                'recurrence_ends_on' => $endDate,
                'duration' => 5 / 60,
                'hour' => 8 + $caseIndex,
            ])->assertCreated();

            $seriesId = $response->json('data.id');
            $calendar = $this->actingAs($user)->getJson(
                "/api/v1/tasks/calendar?from={$scheduledDate}&to={$endDate}",
            )->assertOk();
            $actual = collect($calendar->json('data'))
                ->where('seriesId', $seriesId)
                ->pluck('scheduledDate')
                ->all();
            $this->assertSame($expectedDates, $actual);
        }
    }

    public function test_task_duration_uses_five_minute_increments_and_daily_work_hours_maximum(): void
    {
        $user = User::factory()->create(['max_daily_work_hours' => 2]);
        $client = Client::factory()->create(['user_id' => $user->id]);

        $this->actingAs($user)->postJson('/api/v1/tasks', [
            'client_id' => $client->id,
            'title' => 'Five minute task',
            'scheduled_date' => '2026-10-13',
            'duration' => 5 / 60,
        ])->assertCreated();

        $this->actingAs($user)->postJson('/api/v1/tasks', [
            'client_id' => $client->id,
            'title' => 'One hour fifteen minute task',
            'scheduled_date' => '2026-10-13',
            'duration' => 1.25,
        ])->assertCreated();

        $this->actingAs($user)->postJson('/api/v1/tasks', [
            'client_id' => $client->id,
            'title' => 'Six minute task',
            'scheduled_date' => '2026-10-13',
            'duration' => 0.1,
        ])->assertUnprocessable()->assertJsonValidationErrors('duration');

        $this->actingAs($user)->postJson('/api/v1/tasks', [
            'client_id' => $client->id,
            'title' => 'Too long task',
            'scheduled_date' => '2026-10-13',
            'duration' => 2.5,
        ])->assertUnprocessable()->assertJsonValidationErrors('duration');
    }
}
