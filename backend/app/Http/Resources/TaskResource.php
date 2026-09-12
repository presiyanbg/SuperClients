<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class TaskResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id' => $this->id,
            'clientId' => $this->client_id,
            'taskGroupId' => $this->task_group_id,
            'taskPriorityId' => $this->task_priority_id,
            'taskPriority' => $this->whenLoaded('priority', function () {
                return $this->priority ? [
                    'id' => $this->priority->id,
                    'name' => $this->priority->name,
                    'sortOrder' => $this->priority->sort_order,
                ] : null;
            }),
            'taskGroup' => $this->whenLoaded('group', function () {
                return $this->group ? [
                    'id' => $this->group->id,
                    'title' => $this->group->title,
                    'quantity' => $this->group->quantity,
                ] : null;
            }),
            'number' => $this->number,
            'title' => $this->title,
            'info' => $this->info,
            'date' => $this->scheduled_date?->toDateString(),
            'scheduledDate' => $this->scheduled_date?->toDateString(),
            'dueDate' => $this->due_date?->toDateString(),
            'hour' => $this->hour,
            'duration' => $this->duration,
            'overworkWarning' => (bool) ($this->overwork_warning ?? false),
            'status' => $this->status?->value,
            'completedAt' => $this->completed_at?->toIso8601String(),
            'createdAt' => $this->created_at?->toIso8601String(),
            'updatedAt' => $this->updated_at?->toIso8601String(),
        ];
    }
}
