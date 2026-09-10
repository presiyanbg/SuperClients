<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreJobPriorityRequest;
use App\Http\Requests\UpdateJobPriorityRequest;
use App\Http\Resources\StatusResource;
use App\Models\JobPriority;
use Illuminate\Http\Request;

class JobPriorityController extends Controller
{
    public function index(Request $request)
    {
        return StatusResource::collection(JobPriority::orderBy('sort_order')->orderBy('name')->get());
    }

    public function store(StoreJobPriorityRequest $request)
    {
        $data = $request->validated();
        $data['user_id'] = $request->user()->id;
        $data['sort_order'] ??= ((int) JobPriority::max('sort_order')) + 1;
        $priority = JobPriority::create($data);

        return new StatusResource($priority);
    }

    public function show(JobPriority $jobPriority)
    {
        $this->authorize('view', $jobPriority);

        return new StatusResource($jobPriority);
    }

    public function update(UpdateJobPriorityRequest $request, JobPriority $jobPriority)
    {
        $this->authorize('update', $jobPriority);
        $jobPriority->update($request->validated());

        return new StatusResource($jobPriority->fresh());
    }

    public function destroy(JobPriority $jobPriority)
    {
        $this->authorize('delete', $jobPriority);
        if ($jobPriority->jobs()->exists()) {
            return response()->json(['message' => 'Reassign jobs before deleting this priority.'], 422);
        }
        $jobPriority->delete();

        return response()->noContent();
    }
}
