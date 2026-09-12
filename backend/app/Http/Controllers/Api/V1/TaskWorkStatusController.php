<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreTaskWorkStatusRequest;
use App\Http\Requests\UpdateTaskWorkStatusRequest;
use App\Http\Resources\StatusResource;
use App\Models\TaskWorkStatus;
use Illuminate\Http\Request;

class TaskWorkStatusController extends Controller
{
    public function index(Request $request)
    {
        return StatusResource::collection(TaskWorkStatus::orderBy('label')->get());
    }

    public function store(StoreTaskWorkStatusRequest $request)
    {
        $status = TaskWorkStatus::create($request->validated());

        return new StatusResource($status);
    }

    public function show(TaskWorkStatus $taskWorkStatus)
    {
        return new StatusResource($taskWorkStatus);
    }

    public function update(UpdateTaskWorkStatusRequest $request, TaskWorkStatus $taskWorkStatus)
    {
        $taskWorkStatus->update($request->validated());

        return new StatusResource($taskWorkStatus->fresh());
    }

    public function destroy(TaskWorkStatus $taskWorkStatus)
    {
        $taskWorkStatus->delete();

        return response()->noContent();
    }
}
