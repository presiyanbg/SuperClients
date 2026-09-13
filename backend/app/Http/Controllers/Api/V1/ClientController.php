<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreClientRequest;
use App\Http\Requests\UpdateClientRequest;
use App\Http\Resources\ClientResource;
use App\Models\Client;
use Illuminate\Http\Request;

class ClientController extends Controller
{
    public function index(Request $request)
    {
        $query = Client::with('status')->withTimeDreamerStats();

        if ($request->boolean('archived')) {
            $query = Client::withTrashed()
                ->with('status')
                ->withTimeDreamerStats()
                ->whereNotNull('deleted_at');
        }

        $clients = $query->orderBy('name')->get();
        return ClientResource::collection($clients);
    }

    public function store(StoreClientRequest $request)
    {
        $data = $request->validated();
        $data['user_id'] = auth()->id();
        $client = Client::create($data);
        $client->load('status')->loadTimeDreamerStats();
        return new ClientResource($client);
    }

    public function show(Client $client)
    {
        $this->authorize('view', $client);
        $client->load('status')->loadTimeDreamerStats();
        return new ClientResource($client);
    }

    public function update(UpdateClientRequest $request, Client $client)
    {
        $this->authorize('update', $client);
        $client->update($request->validated());
        $client->load('status')->loadTimeDreamerStats();
        return new ClientResource($client);
    }

    public function destroy(Client $client)
    {
        $this->authorize('delete', $client);
        $client->delete();
        return response()->noContent();
    }

    public function restore(string $client)
    {
        $client = Client::withTrashed()->findOrFail($client);
        $this->authorize('update', $client);
        $client->restore();
        $client->load('status')->loadTimeDreamerStats();

        return new ClientResource($client);
    }
}
