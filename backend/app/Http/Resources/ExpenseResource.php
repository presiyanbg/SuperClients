<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class ExpenseResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id' => $this->id,
            'jobId' => $this->job_id,
            'label' => $this->label,
            'amount' => $this->amount,
            'date' => $this->date?->toDateString(),
            'category' => $this->category,
            'status' => $this->whenLoaded('status', function () {
                return $this->status ? [
                    'id' => $this->status->id,
                    'key' => $this->status->key,
                    'label' => $this->status->label,
                ] : null;
            }),
            'billable' => (bool) $this->billable,
            'markup' => $this->markup,
            'rebillPaid' => (bool) $this->rebill_paid,
            'createdAt' => $this->created_at?->toIso8601String(),
            'updatedAt' => $this->updated_at?->toIso8601String(),
        ];
    }
}
