<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\JobWorkStatus;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class JobGroupTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_can_create_a_group_of_jobs(): void
    {
        $user = User::factory()->create();
        $client = Client::factory()->create(['user_id' => $user->id]);
        $workStatus = JobWorkStatus::create(['key' => 'pending-work', 'label' => 'Pending work']);

        $response = $this->actingAs($user)->postJson('/api/v1/jobs/group', [
            'client_id' => $client->id,
            'title' => 'Short video',
            'quantity' => 3,
            'work_status_id' => $workStatus->id,
            'date' => now()->toDateString(),
            'duration' => 1,
        ]);

        $response->assertCreated()->assertJsonCount(3, 'data');
        $this->assertDatabaseCount('job_groups', 1);
        $this->assertDatabaseCount('jobs_main', 3);
        $this->assertDatabaseHas('jobs_main', ['title' => 'Short video 01']);
        $this->assertDatabaseHas('jobs_main', ['title' => 'Short video 03']);
    }

    public function test_group_due_dates_can_be_distributed_by_month_without_weekends(): void
    {
        CarbonImmutable::setTestNow('2026-09-09');
        $user = User::factory()->create();
        $client = Client::factory()->create(['user_id' => $user->id]);
        $workStatus = JobWorkStatus::create(['key' => 'pending-work', 'label' => 'Pending work']);

        $this->actingAs($user)->postJson('/api/v1/jobs/group', [
            'client_id' => $client->id,
            'title' => 'Monthly report',
            'quantity' => 3,
            'work_status_id' => $workStatus->id,
            'scheduled_date' => '2026-09-01',
            'due_date' => '2026-09-30',
            'distribute_due_dates' => true,
        ])->assertCreated();

        $this->assertDatabaseHas('jobs_main', ['title' => 'Monthly report 01', 'due_date' => '2026-09-30 00:00:00']);
        $this->assertDatabaseHas('jobs_main', ['title' => 'Monthly report 02', 'due_date' => '2026-09-23 00:00:00']);
        $this->assertDatabaseHas('jobs_main', ['title' => 'Monthly report 03', 'due_date' => '2026-09-16 00:00:00']);
        CarbonImmutable::setTestNow();
    }
}
