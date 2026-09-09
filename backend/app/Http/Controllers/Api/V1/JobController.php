<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreJobRequest;
use App\Http\Requests\StoreJobGroupRequest;
use App\Http\Requests\UpdateJobRequest;
use App\Http\Requests\PatchJobDateRequest;
use App\Http\Requests\PatchJobScheduleRequest;
use App\Http\Resources\JobResource;
use App\Models\Job;
use App\Models\JobGroup;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Request;

class JobController extends Controller
{
    public function index(Request $request)
    {
        $query = Job::with(['workStatus', 'group']);

        if ($request->filled('week')) {
            $week = (string) $request->query('week');
            preg_match('/^(\d{4})-W(\d{2})$/', $week, $parts);
            $start = count($parts) === 3
                ? CarbonImmutable::now()->setISODate((int) $parts[1], (int) $parts[2], 1)
                : null;

            if (! $start || $start->format('o-\\WW') !== $week) {
                abort(422, 'The week must use the YYYY-WW format.');
            }

            $query->whereBetween('date', [$start->toDateString(), $start->endOfWeek()->toDateString()]);
        } elseif ($request->filled('from') || $request->filled('to')) {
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
        $job->load(['workStatus']);
        return new JobResource($job);
    }

    public function storeGroup(StoreJobGroupRequest $request)
    {
        $data = $request->validated();
        $quantity = $data['quantity'];

        $jobs = DB::transaction(function () use ($data, $quantity) {
            $group = JobGroup::create([
                'client_id' => $data['client_id'],
                'title' => $data['title'],
                'quantity' => $quantity,
            ]);
            $nextNumber = ((int) Job::where('client_id', $data['client_id'])->max('number')) + 1;

            return collect(range(1, $quantity))->map(function (int $index) use ($data, $group, $quantity, $nextNumber) {
                return Job::create([
                    'client_id' => $data['client_id'],
                    'job_group_id' => $group->id,
                    'number' => $nextNumber + $index - 1,
                    'title' => sprintf('%s %02d', $data['title'], $index),
                    'info' => $data['info'] ?? null,
                    'work_status_id' => $data['work_status_id'],
                    'date' => $data['date'],
                    'hour' => $data['hour'] ?? null,
                    'duration' => $data['duration'] ?? 1,
                ]);
            });
        });

        $jobs = Job::whereIn('id', $jobs->pluck('id'))
            ->with(['workStatus', 'group'])
            ->get();

        return JobResource::collection($jobs)->response()->setStatusCode(201);
    }

    public function show(Job $job)
    {
        $this->authorize('view', $job);
        $job->load(['workStatus', 'group']);
        return new JobResource($job);
    }

    public function update(UpdateJobRequest $request, Job $job)
    {
        $this->authorize('update', $job);
        $job->update($request->validated());
        $job->load(['workStatus', 'group']);
        return new JobResource($job);
    }

    public function patchDate(PatchJobDateRequest $request, Job $job)
    {
        $this->authorize('update', $job);
        $job->date = $request->validated()['date'];
        $job->save();
        $job->load(['workStatus', 'group']);
        return new JobResource($job);
    }

    public function patchSchedule(PatchJobScheduleRequest $request, Job $job)
    {
        $this->authorize('update', $job);
        $job->update($request->validated());
        $job->load(['workStatus']);

        return new JobResource($job);
    }

    public function destroy(Job $job)
    {
        $this->authorize('delete', $job);
        $job->delete();
        return response()->noContent();
    }
}
