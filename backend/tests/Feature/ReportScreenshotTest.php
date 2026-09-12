<?php

namespace Tests\Feature;

use App\Models\Report;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Tests\TestCase;

class ReportScreenshotTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_signed_screenshot_url_serves_the_private_report_image(): void
    {
        Storage::fake('public');
        $user = User::factory()->create();
        $path = 'report-screenshots/2026/09/example.png';
        Storage::disk('public')->put($path, 'screenshot');
        $report = Report::create([
            'user_id' => $user->id,
            'description' => 'A report',
            'screenshot_url' => $path,
            'route' => '/dashboard',
            'status' => 'open',
        ]);

        $url = URL::temporarySignedRoute('report-screenshot', now()->addMinutes(15), ['report' => $report], absolute: false);

        $this->get($url)->assertOk()->assertHeader('content-type', 'image/png');
    }
}
