<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreTaskPriorityRequest;
use App\Http\Requests\UpdateTaskPriorityRequest;
use App\Http\Resources\StatusResource;
use App\Models\TaskPriority;
use Illuminate\Http\Request;

class TaskPriorityController extends Controller
{
    public function index(Request $request)
    {
        return StatusResource::collection(TaskPriority::orderBy('sort_order')->orderBy('name')->get());
    }

    public function store(StoreTaskPriorityRequest $request)
    {
        $data = $request->validated();
        $data['user_id'] = $request->user()->id;
        $data['sort_order'] ??= ((int) TaskPriority::max('sort_order')) + 1;
        $priority = TaskPriority::create($data);

        return new StatusResource($priority);
    }

    public function show(TaskPriority $taskPriority)
    {
        $this->authorize('view', $taskPriority);

        return new StatusResource($taskPriority);
    }

    public function update(UpdateTaskPriorityRequest $request, TaskPriority $taskPriority)
    {
        $this->authorize('update', $taskPriority);
        $taskPriority->update($request->validated());

        return new StatusResource($taskPriority->fresh());
    }

    public function destroy(TaskPriority $taskPriority)
    {
        $this->authorize('delete', $taskPriority);
        if ($taskPriority->tasks()->exists()) {
            return response()->json(['message' => 'Reassign tasks before deleting this priority.'], 422);
        }
        $taskPriority->delete();

        return response()->noContent();
    }
}
