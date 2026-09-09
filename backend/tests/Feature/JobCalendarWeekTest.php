<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Job;
use App\Models\User;
use Database\Seeders\StatusLookupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class JobCalendarWeekTest extends TestCase
{
    use RefreshDatabase;

    public function test_week_query_returns_only_jobs_in_iso_week(): void
    {
        $this->seed(StatusLookupSeeder::class);

        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id]);

        $inWeek = now()->startOfWeek()->addDays(2);
        Job::factory()->create(['client_id' => $client->id, 'date' => $inWeek->toDateString()]);
        Job::factory()->create(['client_id' => $client->id, 'date' => $inWeek->copy()->addWeek()->toDateString()]);

        $response = $this->getJson('/api/v1/jobs?week=' . $inWeek->format('o-\\WW'));

        $response->assertOk();
        $this->assertCount(1, $response->json('data'));
    }

    public function test_calendar_endpoint_returns_only_scheduled_jobs_in_selected_week(): void
    {
        $this->seed(StatusLookupSeeder::class);

        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id]);
        $weekStart = now()->startOfWeek();

        Job::factory()->create([
            'client_id' => $client->id,
            'date' => $weekStart->addDays(2)->toDateString(),
            'hour' => 10,
        ]);
        Job::factory()->create([
            'client_id' => $client->id,
            'date' => $weekStart->addDays(2)->toDateString(),
            'hour' => null,
        ]);
        Job::factory()->create([
            'client_id' => $client->id,
            'date' => $weekStart->addWeek()->toDateString(),
            'hour' => 10,
        ]);

        $response = $this->getJson('/api/v1/jobs/calendar?week=' . $weekStart->format('o-\\WW'));

        $response->assertOk();
        $this->assertCount(1, $response->json('data'));
    }

    public function test_unassigned_endpoint_returns_ten_jobs_per_page(): void
    {
        $this->seed(StatusLookupSeeder::class);

        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id]);

        Job::factory()->count(11)->create([
            'client_id' => $client->id,
            'hour' => null,
        ]);

        $response = $this->getJson('/api/v1/jobs/unassigned?page=1');

        $response->assertOk();
        $response->assertJsonPath('meta.per_page', 10);
        $response->assertJsonPath('meta.total', 11);
        $this->assertCount(10, $response->json('data'));
    }

    public function test_jobs_endpoint_paginates_and_filters_by_client(): void
    {
        $this->seed(StatusLookupSeeder::class);

        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id]);
        $otherClient = Client::factory()->create(['user_id' => $user->id]);

        Job::factory()->count(11)->create(['client_id' => $client->id]);
        Job::factory()->count(2)->create(['client_id' => $otherClient->id]);

        $response = $this->getJson('/api/v1/jobs?page=1&client_id=' . $client->id);

        $response->assertOk();
        $response->assertJsonPath('meta.per_page', 10);
        $response->assertJsonPath('meta.total', 11);
        $this->assertCount(10, $response->json('data'));
        $this->assertSame(
            [$client->id],
            collect($response->json('data'))->pluck('clientId')->unique()->values()->all(),
        );
    }
}
