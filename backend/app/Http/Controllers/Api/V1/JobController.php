<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\JobStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\PatchJobDateRequest;
use App\Http\Requests\PatchJobScheduleRequest;
use App\Http\Requests\StoreJobGroupRequest;
use App\Http\Requests\StoreJobRequest;
use App\Http\Requests\UpdateJobRequest;
use App\Http\Resources\JobResource;
use App\Models\Job;
use App\Models\JobGroup;
use App\Models\JobPriority;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class JobController extends Controller
{
    public function calendar(Request $request)
    {
        if ($request->filled('from') && $request->filled('to')) {
            $start = CarbonImmutable::parse((string) $request->query('from'))->startOfDay();
            $end = CarbonImmutable::parse((string) $request->query('to'))->endOfDay();

            return JobResource::collection(
                Job::with(['group', 'priority'])
                    ->whereNotNull('hour')
                    ->whereBetween('scheduled_date', [$start->toDateString(), $end->toDateString()])
                    ->orderBy('scheduled_date')
                    ->orderBy('hour')
                    ->get(),
            );
        }

        $week = (string) $request->query('week');
        preg_match('/^(\d{4})-W(\d{2})$/', $week, $parts);
        $start = count($parts) === 3
            ? CarbonImmutable::now()->setISODate((int) $parts[1], (int) $parts[2], 1)
            : null;

        if (! $start || $start->format('o-\\WW') !== $week) {
            abort(422, 'The week must use the YYYY-WW format.');
        }

        $jobs = Job::with(['group', 'priority'])
            ->whereNotNull('hour')
            ->whereBetween('scheduled_date', [
                $start->toDateString(),
                $start->endOfWeek()->toDateString(),
            ])
            ->leftJoin('job_priorities', 'jobs_main.job_priority_id', '=', 'job_priorities.id')
            ->select('jobs_main.*')
            ->orderBy('jobs_main.due_date')
            ->orderByDesc('job_priorities.sort_order')
            ->orderBy('jobs_main.scheduled_date')
            ->orderBy('jobs_main.hour')
            ->get();

        return JobResource::collection($jobs);
    }

    public function unassigned()
    {
        $jobs = Job::with(['group', 'priority'])
            ->whereNull('hour')
            ->leftJoin('job_priorities', 'jobs_main.job_priority_id', '=', 'job_priorities.id')
            ->select('jobs_main.*')
            ->orderBy('jobs_main.due_date')
            ->orderByDesc('job_priorities.sort_order')
            ->orderBy('jobs_main.created_at')
            ->paginate(10);

        return JobResource::collection($jobs);
    }

    public function index(Request $request)
    {
        $query = Job::with(['group', 'priority']);

        if ($request->filled('status')) {
            $query->where('status', $request->query('status'));
        }

        if ($request->filled('week')) {
            $week = (string) $request->query('week');
            preg_match('/^(\d{4})-W(\d{2})$/', $week, $parts);
            $start = count($parts) === 3
                ? CarbonImmutable::now()->setISODate((int) $parts[1], (int) $parts[2], 1)
                : null;

            if (! $start || $start->format('o-\\WW') !== $week) {
                abort(422, 'The week must use the YYYY-WW format.');
            }

            $query->whereBetween('scheduled_date', [$start->toDateString(), $start->endOfWeek()->toDateString()]);
        } elseif ($request->filled('from') || $request->filled('to')) {
            $from = $request->query('from');
            $to = $request->query('to');
            if ($from) {
                $query->where('scheduled_date', '>=', $from);
            }
            if ($to) {
                $query->where('scheduled_date', '<=', $to);
            }
        }

        if ($request->filled('client_id')) {
            $query->where('client_id', $request->query('client_id'));
        }

        if ($request->filled('due_month')) {
            $month = (string) $request->query('due_month');
            $start = CarbonImmutable::createFromFormat('!Y-m', $month);

            if (! $start || $start->format('Y-m') !== $month) {
                abort(422, 'The month must use the YYYY-MM format.');
            }

            $query->whereBetween('due_date', [
                $start->startOfMonth()->toDateString(),
                $start->endOfMonth()->toDateString(),
            ]);
        }

        if ($request->filled('scheduled_month')) {
            $month = (string) $request->query('scheduled_month');
            $start = CarbonImmutable::createFromFormat('!Y-m', $month);

            if (! $start || $start->format('Y-m') !== $month) {
                abort(422, 'The scheduled month must use the YYYY-MM format.');
            }

            $query->whereBetween('scheduled_date', [
                $start->startOfMonth()->toDateString(),
                $start->endOfMonth()->toDateString(),
            ]);
        }

        if ($request->filled('page')) {
            return JobResource::collection(
                $query->leftJoin('job_priorities', 'jobs_main.job_priority_id', '=', 'job_priorities.id')
                    ->select('jobs_main.*')
                    ->orderBy('jobs_main.due_date')
                    ->orderByDesc('job_priorities.sort_order')
                    ->orderBy('jobs_main.title')
                    ->paginate(10),
            );
        }

        $jobs = $query
            ->leftJoin('job_priorities', 'jobs_main.job_priority_id', '=', 'job_priorities.id')
            ->select('jobs_main.*')
            ->orderBy('jobs_main.due_date')
            ->orderByDesc('job_priorities.sort_order')
            ->orderBy('jobs_main.title')
            ->get();

        return JobResource::collection($jobs);
    }

    public function store(StoreJobRequest $request)
    {
        $data = $request->validated();
        $data['due_date'] ??= $data['scheduled_date'];
        $data['job_priority_id'] ??= $this->defaultPriorityId();
        $job = Job::create($data);
        $this->setOverworkWarning($job, $request->user());

        return new JobResource($job);
    }

    public function storeGroup(StoreJobGroupRequest $request)
    {
        $data = $request->validated();
        $data['job_priority_id'] ??= $this->defaultPriorityId();
        $quantity = $data['quantity'];
        $dueDate = isset($data['due_date'])
            ? CarbonImmutable::parse($data['due_date'])
            : CarbonImmutable::parse($data['scheduled_date']);
        $today = CarbonImmutable::today();
        $dueDate = $dueDate->lessThan($today) ? $today : $dueDate;
        $spacing = max(1, intdiv($this->weekdayCount($today, $dueDate), $quantity));

        $jobs = DB::transaction(function () use ($data, $quantity, $dueDate, $spacing, $today) {
            $group = JobGroup::create([
                'client_id' => $data['client_id'],
                'title' => $data['title'],
                'quantity' => $quantity,
            ]);
            $nextNumber = ((int) Job::where('client_id', $data['client_id'])->max('number')) + 1;

            return collect(range(1, $quantity))->map(function (int $index) use ($data, $group, $nextNumber, $dueDate, $spacing, $today) {
                $jobDueDate = $data['distribute_due_dates'] ?? false
                    ? $this->distributedDueDate($dueDate, $today, $spacing, $index - 1)
                    : ($data['due_date'] ?? $data['scheduled_date']);

                return Job::create([
                    'client_id' => $data['client_id'],
                    'job_group_id' => $group->id,
                    'job_priority_id' => $data['job_priority_id'],
                    'number' => $nextNumber + $index - 1,
                    'title' => sprintf('%s %02d', $data['title'], $index),
                    'info' => $data['info'] ?? null,
                    'status' => $data['status'] ?? JobStatus::NotStarted,
                    'scheduled_date' => $data['scheduled_date'],
                    'due_date' => $jobDueDate instanceof CarbonImmutable ? $jobDueDate->toDateString() : $jobDueDate,
                    'hour' => $data['hour'] ?? null,
                    'duration' => $data['duration'] ?? 1,
                ]);
            });
        });

        $jobs = Job::whereIn('id', $jobs->pluck('id'))
            ->with(['group', 'priority'])
            ->get();
        $jobs->each(fn (Job $job) => $this->setOverworkWarning($job, $request->user()));

        return JobResource::collection($jobs)->response()->setStatusCode(201);
    }

    private function defaultPriorityId(): ?string
    {
        return JobPriority::orderBy('sort_order')->value('id');
    }

    private function distributedDueDate(CarbonImmutable $dueDate, CarbonImmutable $today, int $spacing, int $offset): CarbonImmutable
    {
        $date = $dueDate;
        for ($step = 0; $step < $spacing * $offset; $step++) {
            $date = $date->subDay();
            while ($date->isWeekend()) {
                $date = $date->subDay();
            }
        }

        return $this->weekdayDueDate($date->lessThan($today) ? $today : $date);
    }

    private function weekdayDueDate(CarbonImmutable $date): CarbonImmutable
    {
        while ($date->isWeekend()) {
            $date = $date->subDay();
        }

        return $date;
    }

    private function weekdayCount(CarbonImmutable $start, CarbonImmutable $end): int
    {
        $count = 0;
        for ($date = $start; $date->lessThanOrEqualTo($end); $date = $date->addDay()) {
            if (! $date->isWeekend()) {
                $count++;
            }
        }

        return max(1, $count);
    }

    public function show(Job $job)
    {
        $this->authorize('view', $job);
        $job->load(['group', 'priority']);

        return new JobResource($job);
    }

    public function update(UpdateJobRequest $request, Job $job)
    {
        $this->authorize('update', $job);
        $job->update($request->validated());
        $job->load(['group', 'priority']);
        $this->setOverworkWarning($job, $request->user());

        return new JobResource($job);
    }

    public function patchDate(PatchJobDateRequest $request, Job $job)
    {
        $this->authorize('update', $job);
        $job->scheduled_date = $request->validated()['scheduled_date'];
        $job->save();
        $job->load(['group', 'priority']);
        $this->setOverworkWarning($job, $request->user());

        return new JobResource($job);
    }

    public function patchSchedule(PatchJobScheduleRequest $request, Job $job)
    {
        $this->authorize('update', $job);
        $job->update($request->validated());
        if ($request->boolean('from_unassigned') && $job->status === JobStatus::NotStarted) {
            $job->update(['status' => JobStatus::InProgress]);
        }
        $this->setOverworkWarning($job, $request->user());

        return new JobResource($job);
    }

    public function destroy(Job $job)
    {
        $this->authorize('delete', $job);
        $job->delete();

        return response()->noContent();
    }

    private function setOverworkWarning(Job $job, $user): void
    {
        if (! $job->scheduled_date || $job->hour === null) {
            $job->setAttribute('overwork_warning', false);

            return;
        }

        $scheduledHours = Job::query()
            ->whereDate('scheduled_date', $job->scheduled_date)
            ->whereNotNull('hour')
            ->sum('duration');

        $job->setAttribute(
            'overwork_warning',
            (float) $scheduledHours > (float) $user->max_daily_work_hours,
        );
    }
}
