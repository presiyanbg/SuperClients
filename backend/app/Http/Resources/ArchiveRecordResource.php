<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class ArchiveRecordResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id' => $this->id,
            'entityType' => $this->entity_type,
            'label' => $this->label,
            'archivedAt' => $this->archived_at,
            'status' => $this->status,
            'createdAt' => $this->created_at,
        ];
    }
}
