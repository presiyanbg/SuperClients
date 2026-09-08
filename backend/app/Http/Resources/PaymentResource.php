<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class PaymentResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id' => $this->id,
            'clientId' => $this->client_id,
            'jobId' => $this->job_id,
            'label' => $this->label,
            'amount' => $this->amount,
            'date' => $this->date?->toDateString(),
            'paid' => (bool) $this->paid,
            'createdAt' => $this->created_at?->toIso8601String(),
            'updatedAt' => $this->updated_at?->toIso8601String(),
        ];
    }
}
