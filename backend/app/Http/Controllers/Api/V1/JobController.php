<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreJobRequest;
use App\Http\Requests\UpdateJobRequest;
use App\Http\Requests\PatchJobDateRequest;
use App\Http\Resources\JobResource;
use App\Models\Job;
use Illuminate\Http\Request;

class JobController extends Controller
{
    public function index(Request $request)
    {
        $query = Job::with(['paymentStatus', 'workStatus']);

        if ($request->filled('from') || $request->filled('to')) {
            $from = $request->query('from');
            $to = $request->query('to');
            if ($from) $query->where('date', '>=', $from);
            if ($to) $query->where('date', '<=', $to);
        }

        $jobs = $query->orderBy('date')->get();
        return JobResource::collection($jobs);
    }

    public function store(StoreJobRequest $request)
    {
        $data = $request->validated();
        $job = Job::create($data);
        $job->load(['paymentStatus', 'workStatus']);
        return new JobResource($job);
    }

    public function show(Job $job)
    {
        $this->authorize('view', $job);
        $job->load(['paymentStatus', 'workStatus']);
        return new JobResource($job);
    }

    public function update(UpdateJobRequest $request, Job $job)
    {
        $this->authorize('update', $job);
        $job->update($request->validated());
        $job->load(['paymentStatus', 'workStatus']);
        return new JobResource($job);
    }

    public function patchDate(PatchJobDateRequest $request, Job $job)
    {
        $this->authorize('update', $job);
        $job->date = $request->validated()['date'];
        $job->save();
        $job->load(['paymentStatus', 'workStatus']);
        return new JobResource($job);
    }

    public function destroy(Job $job)
    {
        $this->authorize('delete', $job);
        $job->delete();
        return response()->noContent();
    }
}
