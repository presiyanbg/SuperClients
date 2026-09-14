<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class ClientResource extends JsonResource
{
    public function toArray($request): array
    {
        $timedCompletedTasks = $this->timed_completed_tasks_count ?? 0;

        return [
            'id' => $this->id,
            'name' => $this->name,
            'phone' => $this->phone,
            'email' => $this->email,
            'status' => $this->when($this->relationLoaded('status'), function () {
                return $this->status ? [
                    'id' => $this->status->id,
                    'name' => $this->status->name,
                ] : null;
            }),
            'about' => $this->about,
            'color' => $this->color,
            'payments' => PaymentResource::collection($this->whenLoaded('payments')),
            'expenses' => ExpenseResource::collection($this->whenLoaded('expenses')),
            'timeDreamer' => $timedCompletedTasks > 0
                && (($this->overrun_timed_completed_tasks_count ?? 0) / $timedCompletedTasks) > 0.5,
            'createdAt' => $this->created_at?->toIso8601String(),
            'updatedAt' => $this->updated_at?->toIso8601String(),
        ];
    }
}
