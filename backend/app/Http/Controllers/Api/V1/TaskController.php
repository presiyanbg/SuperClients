<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\TaskStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\CalendarRangeRequest;
use App\Http\Requests\DeleteTaskOccurrenceRequest;
use App\Http\Requests\PatchTaskDateRequest;
use App\Http\Requests\PatchTaskScheduleRequest;
use App\Http\Requests\StoreTaskRequest;
use App\Http\Requests\UpdateTaskRequest;
use App\Http\Requests\UpdateTaskOccurrenceRequest;
use App\Http\Resources\TaskResource;
use App\Models\Task;
use App\Models\TaskOccurrenceException;
use App\Models\TaskPriority;
use App\Services\TaskOccurrenceService;
use App\Support\CalendarScheduleConflict;
use App\Support\RecurrenceExpander;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TaskController extends Controller
{
    public function __construct(private readonly TaskOccurrenceService $occurrences)
    {
    }

    public function calendar(CalendarRangeRequest $request)
    {
        if ($request->filled('from') && $request->filled('to')) {
            $start = CarbonImmutable::parse((string) $request->query('from'))->startOfDay();
            $end = CarbonImmutable::parse((string) $request->query('to'))->endOfDay();

            return TaskResource::collection($this->occurrences->between($start, $end, true, $request->user()));
        }

        $week = (string) $request->query('week');
        preg_match('/^(\d{4})-W(\d{2})$/', $week, $parts);
        $start = count($parts) === 3
            ? CarbonImmutable::now()->setISODate((int) $parts[1], (int) $parts[2], 1)
            : null;

        if (! $start || $start->format('o-\\WW') !== $week) {
            abort(422, 'The week must use the YYYY-WW format.');
        }

        $tasks = $this->occurrences->between($start, $start->endOfWeek(), true, $request->user());

        return TaskResource::collection($tasks);
    }

    public function unassigned()
    {
        $tasks = Task::with('priority')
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
        $query = Task::with('priority');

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

        $perPage = min(100, max(1, $request->integer('per_page', $request->filled('page') ? 10 : 100)));

        return TaskResource::collection(
            $query
            ->leftJoin('task_priorities', 'tasks_main.task_priority_id', '=', 'task_priorities.id')
            ->select('tasks_main.*')
            ->orderBy('tasks_main.due_date')
            ->orderByDesc('task_priorities.sort_order')
            ->orderBy('tasks_main.title')
            ->paginate($perPage),
        );
    }

    public function store(StoreTaskRequest $request)
    {
        $data = $request->validated();
        $data['due_date'] ??= $data['scheduled_date'];
        $data['task_priority_id'] ??= $this->defaultPriorityId();
        $data['number'] ??= ((int) Task::where('client_id', $data['client_id'])->max('number')) + 1;
        $data['duration'] ??= min(1, $request->user()->max_daily_work_hours);
        if (! empty($data['recurrence_frequency'])) {
            $data['recurrence_interval'] ??= 1;
        }
        $task = Task::create($data);
        $this->setOverworkWarning($task, $request->user());

        return new TaskResource($task);
    }

    private function defaultPriorityId(): ?string
    {
        return TaskPriority::orderBy('sort_order')->value('id');
    }

    public function show(Task $task)
    {
        $this->authorize('view', $task);
        $task->load('priority');

        return new TaskResource($task);
    }

    public function update(UpdateTaskRequest $request, Task $task)
    {
        $this->authorize('update', $task);
        $task->update($request->validated());
        $task->load('priority');
        $this->setOverworkWarning($task, $request->user());

        return new TaskResource($task);
    }

    public function patchDate(PatchTaskDateRequest $request, Task $task)
    {
        $this->authorize('update', $task);
        $task->scheduled_date = $request->validated()['scheduled_date'];
        $task->save();
        $task->load('priority');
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

    public function updateOccurrence(UpdateTaskOccurrenceRequest $request, Task $task, string $occurrenceDate)
    {
        $this->assertOccurrence($task, $occurrenceDate);
        $data = $request->validated();
        $scope = $data['scope'];
        unset($data['scope']);

        if (isset($data['hour'])) {
            $date = $data['scheduled_date'] ?? $occurrenceDate;
            $duration = (float) ($data['duration'] ?? $task->duration);
            if (CalendarScheduleConflict::exists($request->user(), $date, (float) $data['hour'], $duration, $task, null, $occurrenceDate)) {
                throw \Illuminate\Validation\ValidationException::withMessages(['hour' => CalendarScheduleConflict::MESSAGE]);
            }
        }

        if ($scope === 'all') {
            $offset = 0;
            if (isset($data['scheduled_date'])) {
                $offset = CarbonImmutable::parse($occurrenceDate)
                    ->diffInDays(CarbonImmutable::parse($data['scheduled_date']), false);
                $data['scheduled_date'] = CarbonImmutable::parse($task->scheduled_date)
                    ->addDays($offset)
                    ->toDateString();
                if ($task->recurrence_ends_on && (
                    ! array_key_exists('recurrence_ends_on', $data)
                    || $data['recurrence_ends_on'] === $task->recurrence_ends_on->toDateString()
                )) {
                    $data['recurrence_ends_on'] = CarbonImmutable::parse($task->recurrence_ends_on)
                        ->addDays($offset)
                        ->toDateString();
                }
            }
            DB::transaction(function () use ($task, $data, $offset): void {
                $task->update($data);
                if ($offset !== 0) {
                    $this->shiftOccurrenceLinks($task, $offset);
                }
            });
            return new TaskResource($task->fresh('priority'));
        }

        if ($scope === 'following') {
            $newTask = DB::transaction(function () use ($task, $occurrenceDate, $data) {
                $oldEnd = $task->recurrence_ends_on;
                $oldCount = $task->recurrence_count;
                $occurrenceNumber = app(RecurrenceExpander::class)->occurrenceNumber(
                    $task,
                    CarbonImmutable::parse($task->scheduled_date),
                    CarbonImmutable::parse($occurrenceDate),
                );
                $task->update([
                    'recurrence_ends_on' => CarbonImmutable::parse($occurrenceDate)->subDay()->toDateString(),
                    'recurrence_count' => $oldCount ? max(1, $occurrenceNumber - 1) : null,
                ]);
                $newTask = $task->replicate(['collapsed_into_task_id']);
                $newTask->id = null;
                $newTask->scheduled_date = $data['scheduled_date'] ?? $occurrenceDate;
                $newTask->recurrence_ends_on = $oldEnd;
                $newTask->recurrence_count = $oldCount ? $oldCount - $occurrenceNumber + 1 : null;
                $newTask->fill($data);
                $newTask->save();
                $movedOccurrenceDates = TaskOccurrenceException::where('task_id', $task->id)
                    ->whereDate('occurrence_date', '>=', $occurrenceDate)
                    ->pluck('occurrence_date')
                    ->map->toDateString();
                TaskOccurrenceException::where('task_id', $task->id)
                    ->whereDate('occurrence_date', '>=', $occurrenceDate)
                    ->update(['task_id' => $newTask->id]);
                foreach (['notes', 'expenses', 'payments'] as $tableName) {
                    DB::table($tableName)
                        ->where('task_id', $task->id)
                        ->whereIn('task_occurrence_date', $movedOccurrenceDates)
                        ->update(['task_id' => $newTask->id]);
                }
                return $newTask;
            });

            return (new TaskResource($newTask->load('priority')))->response()->setStatusCode(200);
        }

        $exceptionData = $this->exceptionData($data, $occurrenceDate);
        $exception = TaskOccurrenceException::updateOrCreate(
            ['task_id' => $task->id, 'occurrence_date' => $occurrenceDate],
            $exceptionData,
        );
        $task->load('priority');
        $occurrence = $this->occurrences->occurrence($task, CarbonImmutable::parse($occurrenceDate), $exception);

        if ($occurrence === null) {
            return response()->noContent();
        }

        return new TaskResource($occurrence);
    }

    public function destroyOccurrence(DeleteTaskOccurrenceRequest $request, Task $task, string $occurrenceDate)
    {
        $this->assertOccurrence($task, $occurrenceDate);
        $scope = $request->validated()['scope'];
        if ($scope === 'all') {
            $task->delete();
        } elseif ($scope === 'following') {
            $occurrenceNumber = app(RecurrenceExpander::class)->occurrenceNumber(
                $task,
                CarbonImmutable::parse($task->scheduled_date),
                CarbonImmutable::parse($occurrenceDate),
            );
            $task->update([
                'recurrence_ends_on' => CarbonImmutable::parse($occurrenceDate)->subDay()->toDateString(),
                'recurrence_count' => $task->recurrence_count ? max(1, $occurrenceNumber - 1) : null,
            ]);
            TaskOccurrenceException::where('task_id', $task->id)->whereDate('occurrence_date', '>=', $occurrenceDate)->delete();
        } else {
            TaskOccurrenceException::updateOrCreate(
                ['task_id' => $task->id, 'occurrence_date' => $occurrenceDate],
                ['is_deleted' => true],
            );
        }

        return response()->noContent();
    }

    private function assertOccurrence(Task $task, string $occurrenceDate): void
    {
        abort_unless(preg_match('/^\d{4}-\d{2}-\d{2}$/', $occurrenceDate), 404);
        $date = CarbonImmutable::parse($occurrenceDate);
        abort_unless(in_array(
            $occurrenceDate,
            collect(app(RecurrenceExpander::class)->expand($task, $date, $date))->map->toDateString()->all(),
            true,
        ), 404);
    }

    private function exceptionData(array $data, string $occurrenceDate): array
    {
        $exception = [];
        foreach (['title', 'info', 'due_date', 'hour', 'duration', 'status', 'is_skipped'] as $field) {
            if (array_key_exists($field, $data)) {
                $exception[$field] = $data[$field];
            }
        }
        if (array_key_exists('scheduled_date', $data) && $data['scheduled_date'] !== $occurrenceDate) {
            $exception['moved_to_date'] = $data['scheduled_date'];
        }
        if (($data['status'] ?? null) === TaskStatus::Done->value) {
            $exception['completed_at'] = now();
        } elseif (array_key_exists('status', $data)) {
            $exception['completed_at'] = null;
        }

        return $exception;
    }

    private function shiftOccurrenceLinks(Task $task, int $offset): void
    {
        $exceptions = DB::table('task_occurrence_exceptions')->where('task_id', $task->id)->get();
        DB::table('task_occurrence_exceptions')->where('task_id', $task->id)->delete();

        foreach ($exceptions as $exception) {
            $originalDate = CarbonImmutable::parse($exception->occurrence_date)->toDateString();
            $shiftedDate = CarbonImmutable::parse($originalDate)->addDays($offset)->toDateString();
            $row = (array) $exception;
            $row['occurrence_date'] = $shiftedDate;
            if ($exception->moved_to_date) {
                $row['moved_to_date'] = CarbonImmutable::parse($exception->moved_to_date)->addDays($offset)->toDateString();
            }
            DB::table('task_occurrence_exceptions')->insert($row);

            foreach (['notes', 'expenses', 'payments'] as $tableName) {
                DB::table($tableName)
                    ->where('task_id', $task->id)
                    ->whereDate('task_occurrence_date', $originalDate)
                    ->update(['task_occurrence_date' => $shiftedDate]);
            }
        }
    }

    private function setOverworkWarning(Task $task, $user): void
    {
        if (! $task->scheduled_date || $task->hour === null) {
            $task->setAttribute('overwork_warning', false);

            return;
        }

        $date = CarbonImmutable::parse($task->scheduled_date);
        $scheduledHours = $this->occurrences
            ->between($date, $date, true, $user)
            ->sum('duration');

        $task->setAttribute(
            'overwork_warning',
            (float) $scheduledHours > (float) $user->max_daily_work_hours,
        );
    }
}
