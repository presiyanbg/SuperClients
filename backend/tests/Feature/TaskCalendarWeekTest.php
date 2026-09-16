<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Task;
use App\Models\User;
use Database\Seeders\StatusLookupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TaskCalendarWeekTest extends TestCase
{
    use RefreshDatabase;

    public function test_week_query_returns_only_tasks_in_iso_week(): void
    {
        $this->seed(StatusLookupSeeder::class);

        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id]);

        $inWeek = now()->startOfWeek()->addDays(2);
        Task::factory()->create(['client_id' => $client->id, 'date' => $inWeek->toDateString()]);
        Task::factory()->create(['client_id' => $client->id, 'date' => $inWeek->copy()->addWeek()->toDateString()]);

        $response = $this->getJson('/api/v1/tasks?week=' . $inWeek->format('o-\\WW'));

        $response->assertOk();
        $this->assertCount(1, $response->json('data'));
    }

    public function test_calendar_endpoint_returns_only_scheduled_tasks_in_selected_week(): void
    {
        $this->seed(StatusLookupSeeder::class);

        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id]);
        $weekStart = now()->startOfWeek();

        Task::factory()->create([
            'client_id' => $client->id,
            'date' => $weekStart->addDays(2)->toDateString(),
            'hour' => 10,
        ]);
        Task::factory()->create([
            'client_id' => $client->id,
            'date' => $weekStart->addDays(2)->toDateString(),
            'hour' => null,
        ]);
        Task::factory()->create([
            'client_id' => $client->id,
            'date' => $weekStart->addWeek()->toDateString(),
            'hour' => 10,
        ]);

        $response = $this->getJson('/api/v1/tasks/calendar?week=' . $weekStart->format('o-\\WW'));

        $response->assertOk();
        $this->assertCount(1, $response->json('data'));
    }

    public function test_calendar_range_rejects_invalid_and_inverted_dates(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->getJson('/api/v1/tasks/calendar?from=not-a-date&to=2026-09-16')
            ->assertUnprocessable()
            ->assertJsonValidationErrors('from');

        $this->getJson('/api/v1/tasks/calendar?from=2026-09-17&to=2026-09-16')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['from', 'to']);
    }

    public function test_unassigned_endpoint_returns_ten_tasks_per_page(): void
    {
        $this->seed(StatusLookupSeeder::class);

        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id]);

        Task::factory()->count(11)->create([
            'client_id' => $client->id,
            'hour' => null,
        ]);

        $response = $this->getJson('/api/v1/tasks/unassigned?page=1');

        $response->assertOk();
        $response->assertJsonPath('meta.per_page', 10);
        $response->assertJsonPath('meta.total', 11);
        $this->assertCount(10, $response->json('data'));
    }

    public function test_tasks_endpoint_paginates_and_filters_by_client(): void
    {
        $this->seed(StatusLookupSeeder::class);

        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id]);
        $otherClient = Client::factory()->create(['user_id' => $user->id]);

        Task::factory()->count(11)->create(['client_id' => $client->id]);
        Task::factory()->count(2)->create(['client_id' => $otherClient->id]);

        $response = $this->getJson('/api/v1/tasks?page=1&client_id=' . $client->id);

        $response->assertOk();
        $response->assertJsonPath('meta.per_page', 10);
        $response->assertJsonPath('meta.total', 11);
        $this->assertCount(10, $response->json('data'));
        $this->assertSame(
            [$client->id],
            collect($response->json('data'))->pluck('clientId')->unique()->values()->all(),
        );
    }

    public function test_tasks_endpoint_bounds_unpaged_reads(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id]);
        Task::factory()->count(101)->create(['client_id' => $client->id]);

        $this->getJson('/api/v1/tasks')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 100)
            ->assertJsonPath('meta.total', 101)
            ->assertJsonCount(100, 'data');
    }
}
