<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreClientStatusRequest;
use App\Http\Requests\UpdateClientStatusRequest;
use App\Http\Resources\StatusResource;
use App\Models\ClientStatus;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ClientStatusController extends Controller
{
    public function index(Request $request)
    {
        return StatusResource::collection(ClientStatus::orderBy('sort_order')->orderBy('name')->get());
    }

    public function store(StoreClientStatusRequest $request)
    {
        $data = $request->validated();
        $data['user_id'] = $request->user()->id;
        $data['sort_order'] ??= ((int) ClientStatus::max('sort_order')) + 1;
        $status = ClientStatus::create($data);

        return new StatusResource($status);
    }

    public function show(ClientStatus $clientStatus)
    {
        $this->authorize('view', $clientStatus);
        return new StatusResource($clientStatus);
    }

    public function update(UpdateClientStatusRequest $request, ClientStatus $clientStatus)
    {
        $this->authorize('update', $clientStatus);
        $clientStatus->update($request->validated());

        return new StatusResource($clientStatus->fresh());
    }

    public function destroy(ClientStatus $clientStatus)
    {
        $this->authorize('delete', $clientStatus);
        if ($clientStatus->clients()->exists()) {
            return response()->json(['message' => 'Reassign clients before deleting this status.'], 422);
        }
        $clientStatus->delete();

        return response()->noContent();
    }
}
