<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class MomentResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'info' => $this->info,
            'scheduledDate' => $this->scheduled_date?->toDateString(),
            'hour' => $this->hour,
            'duration' => $this->duration,
            'createdAt' => $this->created_at?->toIso8601String(),
            'updatedAt' => $this->updated_at?->toIso8601String(),
        ];
    }
}
