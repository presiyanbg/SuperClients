<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class JobResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id' => $this->id,
            'clientId' => $this->client_id,
            'number' => $this->number,
            'title' => $this->title,
            'info' => $this->info,
            'paymentStatus' => $this->whenLoaded('paymentStatus', function () {
                return $this->paymentStatus ? [
                    'id' => $this->paymentStatus->id,
                    'key' => $this->paymentStatus->key,
                    'label' => $this->paymentStatus->label,
                ] : null;
            }),
            'workStatus' => $this->whenLoaded('workStatus', function () {
                return $this->workStatus ? [
                    'id' => $this->workStatus->id,
                    'key' => $this->workStatus->key,
                    'label' => $this->workStatus->label,
                ] : null;
            }),
            'revenue' => $this->revenue,
            'expenses' => $this->expenses,
            'date' => $this->date?->toDateString(),
            'hour' => $this->hour,
            'duration' => $this->duration,
            'status' => $this->status ?? null,
            'createdAt' => $this->created_at?->toIso8601String(),
            'updatedAt' => $this->updated_at?->toIso8601String(),
        ];
    }
}
