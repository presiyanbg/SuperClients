<?php

namespace Tests\Feature;

use App\Models\Task;
use App\Models\User;
use Database\Seeders\StatusLookupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TaskCalendarTest extends TestCase
{
    use RefreshDatabase;

    public function test_calendar_range_returns_tasks(): void
    {
        $this->seed(StatusLookupSeeder::class);

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $client = \App\Models\Client::factory()->create(['user_id' => $user->id]);
        Task::factory()->create(['date' => now()->toDateString(), 'client_id' => $client->id]);
        Task::factory()->create(['date' => now()->addDays(10)->toDateString(), 'client_id' => $client->id]);

        $from = now()->subDay()->toDateString();
        $to = now()->addDays(5)->toDateString();

        $resp = $this->getJson("/api/v1/tasks?from={$from}&to={$to}");
        $resp->assertStatus(200);
        $this->assertCount(1, $resp->json('data'));
    }
}
