<?php

namespace App\Events;

use App\Http\Resources\ReportResource;
use App\Models\Report;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class ReportUpdated implements ShouldBroadcastNow
{
    use Dispatchable, SerializesModels;

    public function __construct(
        public Report $report,
        private readonly bool $notifyReporter = true,
        private readonly bool $notifyAdmins = true,
    ) {}

    public function broadcastOn(): array
    {
        return array_values(array_filter([
            $this->notifyReporter ? new PrivateChannel('user.'.$this->report->user_id) : null,
            $this->notifyAdmins ? new PrivateChannel('admins') : null,
        ]));
    }

    public function broadcastAs(): string
    {
        return 'report.updated';
    }

    public function broadcastWith(): array
    {
        // Database defaults (such as the initial status) are not hydrated on
        // the model returned by create(), so broadcast a fresh representation.
        $report = $this->report->fresh(['user', 'messages.sender']);

        return ['report' => (new ReportResource($report))->resolve()];
    }
}
