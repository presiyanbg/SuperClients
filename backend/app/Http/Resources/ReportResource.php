<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\URL;

class ReportResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'description' => $this->description,
            'screenshotUrl' => URL::temporarySignedRoute('report-screenshot', now()->addMinutes(15), ['report' => $this->id], absolute: false),
            'route' => $this->route,
            'deviceInfo' => $this->device_info,
            'appVersion' => $this->app_version,
            'status' => $this->status,
            'adminUnread' => $this->admin_read_at === null || ($this->relationLoaded('messages') && $this->messages->contains(fn ($message) => ! $message->sender?->is_admin && $message->read_at === null)),
            'createdAt' => $this->created_at?->toISOString(),
            'user' => $this->whenLoaded('user', fn () => ['id' => $this->user->id, 'name' => $this->user->name, 'email' => $this->user->email]),
            'messages' => $this->whenLoaded('messages', fn () => $this->messages->map(fn ($message) => [
                'id' => $message->id,
                'senderId' => $message->sender_id,
                'senderName' => $message->sender?->name,
                'message' => $message->message,
                'createdAt' => $message->created_at?->toISOString(),
                'readAt' => $message->read_at?->toISOString(),
            ])),
        ];
    }
}
