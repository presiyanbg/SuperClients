<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\ClientError;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class ClientErrorController extends Controller
{
    public function store(Request $request): Response
    {
        $data = $request->validate([
            'source' => ['required', 'in:api,window,unhandled_rejection,react_boundary'],
            'message' => ['required', 'string', 'max:2000'],
            'status' => ['nullable', 'integer', 'between:100,599'],
            'method' => ['nullable', 'string', 'max:10'],
            'api_path' => ['nullable', 'string', 'max:2048'],
            'route' => ['nullable', 'string', 'max:2048'],
            'stack' => ['nullable', 'string', 'max:20000'],
            'context' => ['nullable', 'array'],
        ]);

        ClientError::create([...$data, 'user_id' => $request->user('sanctum')?->id, 'user_agent' => $request->userAgent()]);

        return response()->noContent();
    }
}
