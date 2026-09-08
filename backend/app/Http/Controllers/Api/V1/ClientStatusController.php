<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreClientStatusRequest;
use App\Http\Requests\UpdateClientStatusRequest;
use App\Http\Resources\StatusResource;
use App\Models\ClientStatus;
use Illuminate\Http\Request;

class ClientStatusController extends Controller
{
    public function index(Request $request)
    {
        return StatusResource::collection(ClientStatus::orderBy('label')->get());
    }

    public function store(StoreClientStatusRequest $request)
    {
        $status = ClientStatus::create($request->validated());

        return new StatusResource($status);
    }

    public function show(ClientStatus $clientStatus)
    {
        return new StatusResource($clientStatus);
    }

    public function update(UpdateClientStatusRequest $request, ClientStatus $clientStatus)
    {
        $clientStatus->update($request->validated());

        return new StatusResource($clientStatus->fresh());
    }

    public function destroy(ClientStatus $clientStatus)
    {
        $clientStatus->delete();

        return response()->noContent();
    }
}
