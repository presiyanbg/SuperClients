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
}
