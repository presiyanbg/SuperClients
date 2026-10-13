<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class NoteResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id' => $this->id,
            'clientId' => $this->client_id,
            'clientName' => $this->whenLoaded('client', fn () => $this->client?->name),
            'taskId' => $this->task_id,
            'taskOccurrenceDate' => $this->task_occurrence_date?->toDateString(),
            'taskName' => $this->whenLoaded('task', fn () => $this->task?->title),
            'plannedTime' => $this->planned_time,
            'actualTimeChoice' => $this->actual_time_choice,
            'wasTimeAsPlanned' => $this->was_time_as_planned,
            'noteText' => $this->note_text,
            'createdAt' => $this->created_at?->toIso8601String(),
        ];
    }
}
