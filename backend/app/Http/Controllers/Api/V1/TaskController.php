<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\TaskStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\PatchTaskDateRequest;
use App\Http\Requests\PatchTaskScheduleRequest;
use App\Http\Requests\StoreTaskGroupRequest;
use App\Http\Requests\StoreTaskRequest;
use App\Http\Requests\UpdateTaskRequest;
use App\Http\Resources\TaskResource;
use App\Models\Task;
use App\Models\TaskGroup;
use App\Models\TaskPriority;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TaskController extends Controller
{
    public function calendar(Request $request)
    {
        if ($request->filled('from') && $request->filled('to')) {
            $start = CarbonImmutable::parse((string) $request->query('from'))->startOfDay();
            $end = CarbonImmutable::parse((string) $request->query('to'))->endOfDay();

            return TaskResource::collection(
                Task::with(['group', 'priority'])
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

        $tasks = Task::with(['group', 'priority'])
            ->whereNotNull('hour')
            ->whereBetween('scheduled_date', [
                $start->toDateString(),
                $start->endOfWeek()->toDateString(),
            ])
            ->leftJoin('task_priorities', 'tasks_main.task_priority_id', '=', 'task_priorities.id')
            ->select('tasks_main.*')
            ->orderBy('tasks_main.due_date')
            ->orderByDesc('task_priorities.sort_order')
            ->orderBy('tasks_main.scheduled_date')
            ->orderBy('tasks_main.hour')
            ->get();

        return TaskResource::collection($tasks);
    }

    public function unassigned()
    {
        $tasks = Task::with(['group', 'priority'])
            ->whereNull('hour')
            ->leftJoin('task_priorities', 'tasks_main.task_priority_id', '=', 'task_priorities.id')
            ->select('tasks_main.*')
            ->orderBy('tasks_main.due_date')
            ->orderByDesc('task_priorities.sort_order')
            ->orderBy('tasks_main.created_at')
            ->paginate(10);

        return TaskResource::collection($tasks);
    }

    public function index(Request $request)
    {
        $query = Task::with(['group', 'priority']);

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
            return TaskResource::collection(
                $query->leftJoin('task_priorities', 'tasks_main.task_priority_id', '=', 'task_priorities.id')
                    ->select('tasks_main.*')
                    ->orderBy('tasks_main.due_date')
                    ->orderByDesc('task_priorities.sort_order')
                    ->orderBy('tasks_main.title')
                    ->paginate(10),
            );
        }

        $tasks = $query
            ->leftJoin('task_priorities', 'tasks_main.task_priority_id', '=', 'task_priorities.id')
            ->select('tasks_main.*')
            ->orderBy('tasks_main.due_date')
            ->orderByDesc('task_priorities.sort_order')
            ->orderBy('tasks_main.title')
            ->get();

        return TaskResource::collection($tasks);
    }

    public function store(StoreTaskRequest $request)
    {
        $data = $request->validated();
        $data['due_date'] ??= $data['scheduled_date'];
        $data['task_priority_id'] ??= $this->defaultPriorityId();
        $data['number'] ??= ((int) Task::where('client_id', $data['client_id'])->max('number')) + 1;
        $task = Task::create($data);
        $this->setOverworkWarning($task, $request->user());

        return new TaskResource($task);
    }

    public function storeGroup(StoreTaskGroupRequest $request)
    {
        $data = $request->validated();
        $data['task_priority_id'] ??= $this->defaultPriorityId();
        $quantity = $data['quantity'];
        $dueDate = isset($data['due_date'])
            ? CarbonImmutable::parse($data['due_date'])
            : CarbonImmutable::parse($data['scheduled_date']);
        $today = CarbonImmutable::today();
        $dueDate = $dueDate->lessThan($today) ? $today : $dueDate;
        $spacing = max(1, intdiv($this->weekdayCount($today, $dueDate), $quantity));

        $tasks = DB::transaction(function () use ($data, $quantity, $dueDate, $spacing, $today) {
            $group = TaskGroup::create([
                'client_id' => $data['client_id'],
                'title' => $data['title'],
                'quantity' => $quantity,
            ]);
            $nextNumber = ((int) Task::where('client_id', $data['client_id'])->max('number')) + 1;

            return collect(range(1, $quantity))->map(function (int $index) use ($data, $group, $nextNumber, $dueDate, $spacing, $today) {
                $taskDueDate = $data['distribute_due_dates'] ?? false
                    ? $this->distributedDueDate($dueDate, $today, $spacing, $index - 1)
                    : ($data['due_date'] ?? $data['scheduled_date']);

                return Task::create([
                    'client_id' => $data['client_id'],
                    'task_group_id' => $group->id,
                    'task_priority_id' => $data['task_priority_id'],
                    'number' => $nextNumber + $index - 1,
                    'title' => sprintf('%s %02d', $data['title'], $index),
                    'info' => $data['info'] ?? null,
                    'status' => $data['status'] ?? TaskStatus::NotStarted,
                    'scheduled_date' => $data['scheduled_date'],
                    'due_date' => $taskDueDate instanceof CarbonImmutable ? $taskDueDate->toDateString() : $taskDueDate,
                    'hour' => $data['hour'] ?? null,
                    'duration' => $data['duration'] ?? 1,
                ]);
            });
        });

        $tasks = Task::whereIn('id', $tasks->pluck('id'))
            ->with(['group', 'priority'])
            ->get();
        $tasks->each(fn (Task $task) => $this->setOverworkWarning($task, $request->user()));

        return TaskResource::collection($tasks)->response()->setStatusCode(201);
    }

    private function defaultPriorityId(): ?string
    {
        return TaskPriority::orderBy('sort_order')->value('id');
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

    public function show(Task $task)
    {
        $this->authorize('view', $task);
        $task->load(['group', 'priority']);

        return new TaskResource($task);
    }

    public function update(UpdateTaskRequest $request, Task $task)
    {
        $this->authorize('update', $task);
        $task->update($request->validated());
        $task->load(['group', 'priority']);
        $this->setOverworkWarning($task, $request->user());

        return new TaskResource($task);
    }

    public function patchDate(PatchTaskDateRequest $request, Task $task)
    {
        $this->authorize('update', $task);
        $task->scheduled_date = $request->validated()['scheduled_date'];
        $task->save();
        $task->load(['group', 'priority']);
        $this->setOverworkWarning($task, $request->user());

        return new TaskResource($task);
    }

    public function patchSchedule(PatchTaskScheduleRequest $request, Task $task)
    {
        $this->authorize('update', $task);
        $task->update($request->validated());
        if ($request->boolean('from_unassigned') && $task->status === TaskStatus::NotStarted) {
            $task->update(['status' => TaskStatus::InProgress]);
        }
        $this->setOverworkWarning($task, $request->user());

        return new TaskResource($task);
    }

    public function destroy(Task $task)
    {
        $this->authorize('delete', $task);
        $task->delete();

        return response()->noContent();
    }

    private function setOverworkWarning(Task $task, $user): void
    {
        if (! $task->scheduled_date || $task->hour === null) {
            $task->setAttribute('overwork_warning', false);

            return;
        }

        $scheduledHours = Task::query()
            ->whereDate('scheduled_date', $task->scheduled_date)
            ->whereNotNull('hour')
            ->sum('duration');

        $task->setAttribute(
            'overwork_warning',
            (float) $scheduledHours > (float) $user->max_daily_work_hours,
        );
    }
}
