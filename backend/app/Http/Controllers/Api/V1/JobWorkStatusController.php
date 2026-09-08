<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreJobWorkStatusRequest;
use App\Http\Requests\UpdateJobWorkStatusRequest;
use App\Http\Resources\StatusResource;
use App\Models\JobWorkStatus;
use Illuminate\Http\Request;

class JobWorkStatusController extends Controller
{
    public function index(Request $request)
    {
        return StatusResource::collection(JobWorkStatus::orderBy('label')->get());
    }

    public function store(StoreJobWorkStatusRequest $request)
    {
        $status = JobWorkStatus::create($request->validated());

        return new StatusResource($status);
    }

    public function show(JobWorkStatus $jobWorkStatus)
    {
        return new StatusResource($jobWorkStatus);
    }

    public function update(UpdateJobWorkStatusRequest $request, JobWorkStatus $jobWorkStatus)
    {
        $jobWorkStatus->update($request->validated());

        return new StatusResource($jobWorkStatus->fresh());
    }

    public function destroy(JobWorkStatus $jobWorkStatus)
    {
        $jobWorkStatus->delete();

        return response()->noContent();
    }
}
