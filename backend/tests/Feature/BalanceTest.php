<?php

namespace Tests\Feature;

use App\Enums\TaskStatus;
use App\Models\Client;
use App\Models\Moment;
use App\Models\Note;
use App\Models\Payment;
use App\Models\Task;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class BalanceTest extends TestCase
{
    use RefreshDatabase;

    protected function tearDown(): void
    {
        CarbonImmutable::setTestNow();
        parent::tearDown();
    }

    public function test_it_returns_monday_based_balance_recap_and_nudges_for_the_owner(): void
    {
        CarbonImmutable::setTestNow('2026-09-14 12:00:00'); // Monday
        $user = User::factory()->create([
            'created_at' => '2026-09-01',
            'max_daily_work_hours' => 2,
        ]);
        $otherUser = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id]);
        $otherClient = Client::factory()->create(['user_id' => $otherUser->id]);

        $doneTask = Task::factory()->create([
            'client_id' => $client->id,
            'status' => TaskStatus::Done,
            'completed_at' => '2026-09-10 12:00:00',
            'scheduled_date' => '2026-09-14',
            'hour' => 8,
            'duration' => 2,
        ]);
        Note::create([
            'client_id' => $client->id,
            'task_id' => $doneTask->id,
            'planned_time' => 2,
            'actual_time_choice' => 1.5,
        ]);
        $moment = Moment::create([
            'user_id' => $user->id,
            'title' => 'Walk',
            'scheduled_date' => '2026-09-15',
            'hour' => 12,
            'duration' => 1,
        ]);
        $moment->forceFill(['created_at' => '2026-09-01'])->saveQuietly();
        Task::factory()->create([
            'client_id' => $otherClient->id,
            'scheduled_date' => '2026-09-14',
            'hour' => 8,
            'duration' => 9,
        ]);

        foreach (range(0, 4) as $offset) {
            Task::factory()->create([
                'client_id' => $client->id,
                'scheduled_date' => CarbonImmutable::today()->subDays($offset)->toDateString(),
                'hour' => 9,
                'duration' => 2,
            ]);
        }

        $response = $this->getJson('/api/v1/balance');
        $response
            ->assertOk()
            ->assertJsonPath('data.week.from', '2026-09-14')
            ->assertJsonPath('data.week.to', '2026-09-20')
            ->assertJsonPath('data.week.task_hours', 4)
            ->assertJsonPath('data.week.moment_hours', 1)
            ->assertJsonPath('data.week.moments_count', 1)
            ->assertJsonPath('data.recap.completed_tasks', 1)
            ->assertJsonPath('data.recap.within_planned_percent', 100)
            ->assertJsonPath('data.recap.moments_count', 1)
            ->assertJsonPath('data.nudges.no_moments', true)
            ->assertJsonPath('data.nudges.daily_limit_streak', true);
    }

    public function test_it_excludes_tasks_archived_with_a_client_from_balance(): void
    {
        CarbonImmutable::setTestNow('2026-09-14 12:00:00');
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $activeClient = Client::factory()->create(['user_id' => $user->id]);
        $archivedClient = Client::factory()->create(['user_id' => $user->id]);
        Task::factory()->create([
            'client_id' => $activeClient->id,
            'scheduled_date' => '2026-09-14',
            'hour' => 8,
            'duration' => 1,
        ]);
        Task::factory()->create([
            'client_id' => $archivedClient->id,
            'scheduled_date' => '2026-09-14',
            'hour' => 9,
            'duration' => 4,
        ]);
        $archivedClient->forceFill(['archived_at' => now()])->save();

        $this->getJson('/api/v1/balance')
            ->assertOk()
            ->assertJsonPath('data.week.task_hours', 1);
    }

    public function test_gentle_reminder_preferences_control_overdue_payment_nudges_and_the_monday_digest(): void
    {
        CarbonImmutable::setTestNow('2026-09-14 12:00:00'); // Monday
        $user = User::factory()->create([
            'payment_nudges_enabled' => true,
            'weekly_digest_enabled' => true,
        ]);
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id]);
        Task::factory()->create(['client_id' => $client->id, 'status' => TaskStatus::InProgress]);
        Payment::create([
            'user_id' => $user->id,
            'client_id' => $client->id,
            'label' => 'Overdue invoice',
            'amount' => 100,
            'date' => '2026-09-07',
            'status' => 'due',
        ]);

        $this->getJson('/api/v1/balance')
            ->assertOk()
            ->assertJsonPath('data.nudges.overdue_payments.0.label', 'Overdue invoice')
            ->assertJsonPath('data.nudges.weekly_digest.pending_tasks', 1)
            ->assertJsonPath('data.nudges.weekly_digest.overdue_payments', 1);

        $this->putJson('/api/v1/user', [
            'payment_nudges_enabled' => false,
            'weekly_digest_enabled' => false,
        ])->assertOk()
            ->assertJsonPath('paymentNudgesEnabled', false)
            ->assertJsonPath('weeklyDigestEnabled', false);

        $this->getJson('/api/v1/balance')
            ->assertOk()
            ->assertJsonPath('data.nudges.overdue_payments', [])
            ->assertJsonPath('data.nudges.weekly_digest', null);
    }
}
