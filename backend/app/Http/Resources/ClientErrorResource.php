<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ClientErrorResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'source' => $this->source,
            'message' => $this->message,
            'status' => $this->status,
            'method' => $this->method,
            'apiPath' => $this->api_path,
            'route' => $this->route,
            'stack' => $this->stack,
            'context' => $this->context,
            'userAgent' => $this->user_agent,
            'createdAt' => $this->created_at?->toISOString(),
            'user' => $this->whenLoaded('user', fn () => $this->user ? ['id' => $this->user->id, 'name' => $this->user->name, 'email' => $this->user->email] : null),
        ];
    }
}
