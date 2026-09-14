<?php

namespace Tests\Feature;

use App\Events\ReportUpdated;
use App\Models\Report;
use App\Models\User;
use Laravel\Sanctum\Sanctum;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Event;
use Tests\TestCase;

class AdminReportNotificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_read_new_reports_and_user_replies_as_notifications(): void
    {
        $user = User::factory()->create();
        $admin = User::factory()->create(['is_admin' => true]);
        $report = Report::create([
            'user_id' => $user->id,
            'description' => 'Calendar does not save.',
            'screenshot_url' => 'report-screenshots/example.png',
            'route' => '/calendar',
            'status' => 'open',
        ]);

        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/report-notifications')
            ->assertOk()
            ->assertJsonPath('data.0.id', $report->id)
            ->assertJsonPath('data.0.adminUnread', true);

        $this->patchJson("/api/admin/reports/{$report->id}/notifications/read")
            ->assertNoContent();

        $this->assertDatabaseMissing('reports', ['id' => $report->id, 'admin_read_at' => null]);

        $this->getJson('/api/admin/report-notifications')
            ->assertOk()
            ->assertJsonPath('data.0.id', $report->id)
            ->assertJsonPath('data.0.adminUnread', false);

        Sanctum::actingAs($user);
        Event::fake([ReportUpdated::class]);
        $this->postJson("/api/v1/reports/{$report->id}/messages", ['message' => 'Still happening.'])
            ->assertOk();
        Event::assertDispatched(ReportUpdated::class, fn (ReportUpdated $event) => $event->report->is($report));

        Sanctum::actingAs($admin);
        $this->getJson('/api/admin/report-notifications')
            ->assertOk()
            ->assertJsonPath('data.0.id', $report->id)
            ->assertJsonPath('data.0.adminUnread', true);
    }

    public function test_report_broadcast_channels_are_authorized_by_report_ownership(): void
    {
        config([
            'broadcasting.default' => 'reverb',
            'broadcasting.connections.reverb.key' => 'test-key',
            'broadcasting.connections.reverb.secret' => 'test-secret',
            'broadcasting.connections.reverb.app_id' => 'test-app',
        ]);
        Broadcast::forgetDrivers();
        require base_path('routes/channels.php');

        $owner = User::factory()->create();
        $other = User::factory()->create();
        $admin = User::factory()->create(['is_admin' => true]);
        $report = Report::create([
            'user_id' => $owner->id,
            'description' => 'Private report.',
            'screenshot_url' => 'report-screenshots/example.png',
            'route' => '/dashboard',
            'status' => 'open',
        ]);

        Sanctum::actingAs($other);
        $this->postJson('/api/broadcasting/auth', [
            'channel_name' => "private-report.{$report->id}",
            'socket_id' => '1234.5678',
        ])->assertForbidden();

        Sanctum::actingAs($owner);
        $this->postJson('/api/broadcasting/auth', [
            'channel_name' => "private-report.{$report->id}",
            'socket_id' => '1234.5678',
        ])->assertOk();

        Sanctum::actingAs($admin);
        $this->postJson('/api/broadcasting/auth', [
            'channel_name' => 'private-admins',
            'socket_id' => '1234.5678',
        ])->assertOk();
    }
}
