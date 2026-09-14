<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class ArchiveRecordDetailResource extends JsonResource
{
    public function __construct($resource, private readonly string $entityType)
    {
        parent::__construct($resource);
    }

    public function toArray($request): array
    {
        $record = match ($this->entityType) {
            'client' => (new ClientResource($this->resource))->resolve($request),
            'task' => (new TaskResource($this->resource))->resolve($request),
            'expense' => (new ExpenseResource($this->resource))->resolve($request),
            'payment' => (new PaymentResource($this->resource))->resolve($request),
        };

        return [
            'entityType' => $this->entityType,
            'archiveStatus' => $this->archived_at === null ? 'active' : 'archived',
            'record' => [
                ...$record,
                'archivedAt' => $this->archived_at?->toIso8601String(),
            ],
        ];
    }
}
