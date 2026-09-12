<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StatisticsResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'year' => $this['year'],
            'total_clients' => (int) $this['total_clients'],
            'total_tasks' => (int) $this['total_tasks'],
            'total_payments' => (float) $this['total_payments'],
            'total_revenue' => (float) $this['total_revenue'],
            'total_expenses' => (float) $this['total_expenses'],
            'monthly_breakdown' => $this['monthly_breakdown'],
        ];
    }
}
