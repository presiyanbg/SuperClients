<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class ExpenseResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id' => $this->id,
            'clientId' => $this->client_id,
            'taskId' => $this->task_id,
            'taskOccurrenceDate' => $this->task_occurrence_date?->toDateString(),
            'label' => $this->label,
            'amount' => $this->amount,
            'date' => $this->date?->toDateString(),
            'category' => $this->category,
            'status' => $this->status?->value,
            'paidAt' => $this->paid_at?->toIso8601String(),
            'createdAt' => $this->created_at?->toIso8601String(),
            'updatedAt' => $this->updated_at?->toIso8601String(),
        ];
    }
}
