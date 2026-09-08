<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreJobPaymentStatusRequest;
use App\Http\Requests\UpdateJobPaymentStatusRequest;
use App\Http\Resources\StatusResource;
use App\Models\JobPaymentStatus;
use Illuminate\Http\Request;

class JobPaymentStatusController extends Controller
{
    public function index(Request $request)
    {
        return StatusResource::collection(JobPaymentStatus::orderBy('label')->get());
    }

    public function store(StoreJobPaymentStatusRequest $request)
    {
        $status = JobPaymentStatus::create($request->validated());

        return new StatusResource($status);
    }

    public function show(JobPaymentStatus $jobPaymentStatus)
    {
        return new StatusResource($jobPaymentStatus);
    }

    public function update(UpdateJobPaymentStatusRequest $request, JobPaymentStatus $jobPaymentStatus)
    {
        $jobPaymentStatus->update($request->validated());

        return new StatusResource($jobPaymentStatus->fresh());
    }

    public function destroy(JobPaymentStatus $jobPaymentStatus)
    {
        $jobPaymentStatus->delete();

        return response()->noContent();
    }
}
