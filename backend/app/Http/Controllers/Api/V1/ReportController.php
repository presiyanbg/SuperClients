<?php

namespace App\Http\Controllers\Api\V1;

use App\Events\ReportUpdated;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreReportRequest;
use App\Http\Resources\ReportResource;
use App\Models\Report;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ReportController extends Controller
{
    public function store(StoreReportRequest $request): ReportResource
    {
        [$metadata, $content] = explode(',', $request->validated('screenshot'), 2);
        $extension = str_contains($metadata, 'image/png') ? 'png' : 'jpg';
        $path = 'report-screenshots/'.now()->format('Y/m').'/'.uniqid('report_', true).'.'.$extension;
        $screenshot = base64_decode($content, true);
        abort_unless($screenshot !== false, 422, 'The screenshot is invalid.');
        Storage::disk('public')->put($path, $screenshot);

        $report = Report::create([
            ...$request->safe()->except('screenshot'),
            'user_id' => $request->user()->id,
            'screenshot_url' => $path,
        ]);

        // A newly submitted report is an admin notification; the reporter already has its local state.
        ReportUpdated::dispatch($report, notifyReporter: false);

        return new ReportResource($report);
    }

    public function notifications(Request $request)
    {
        $reports = Report::where('user_id', $request->user()->id)
            ->whereHas('messages', fn ($query) => $query->whereHas('sender', fn ($sender) => $sender->where('is_admin', true)))
            ->with(['messages' => fn ($query) => $query->with('sender')->orderBy('created_at')])
            ->latest()->get();

        return ReportResource::collection($reports);
    }

    public function reply(Request $request, Report $report): ReportResource
    {
        abort_unless($report->user_id === $request->user()->id, 403);
        $data = $request->validate(['message' => ['required', 'string', 'max:10000']]);
        $report->messages()->create(['sender_id' => $request->user()->id, 'message' => $data['message']]);
        $report->update(['status' => 'open', 'admin_read_at' => null]);

        ReportUpdated::dispatch($report->fresh(), notifyReporter: false);

        return new ReportResource($report->load('messages.sender'));
    }

    public function markRead(Request $request, Report $report)
    {
        abort_unless($report->user_id === $request->user()->id, 403);
        $report->messages()->whereHas('sender', fn ($sender) => $sender->where('is_admin', true))->whereNull('read_at')->update(['read_at' => now()]);

        return response()->noContent();
    }

    public function screenshot(Report $report)
    {
        $path = $report->screenshotPath();
        abort_unless(Storage::disk('public')->exists($path), 404);

        return Storage::disk('public')->response($path);
    }
}
