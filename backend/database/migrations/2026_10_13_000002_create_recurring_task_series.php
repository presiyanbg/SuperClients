<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public $withinTransaction = true;

    public function up(): void
    {
        Schema::table('tasks_main', function (Blueprint $table) {
            $table->string('recurrence_frequency')->nullable()->index();
            $table->unsignedSmallInteger('recurrence_interval')->nullable();
            $table->json('recurrence_weekdays')->nullable();
            $table->date('recurrence_ends_on')->nullable()->index();
            $table->unsignedInteger('recurrence_count')->nullable();
            $table->uuid('collapsed_into_task_id')->nullable()->index();
        });

        Schema::create('task_occurrence_exceptions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('task_id')->index();
            $table->date('occurrence_date');
            $table->date('moved_to_date')->nullable()->index();
            $table->decimal('hour', 4, 2)->nullable();
            $table->decimal('duration', 6, 4)->nullable();
            $table->string('title')->nullable();
            $table->text('info')->nullable();
            $table->date('due_date')->nullable();
            $table->string('status')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->boolean('is_deleted')->default(false);
            $table->boolean('is_skipped')->default(false);
            $table->uuid('legacy_task_id')->nullable()->index();
            $table->timestamps();

            $table->unique(['task_id', 'occurrence_date']);
            $table->foreign('task_id')->references('id')->on('tasks_main')->cascadeOnDelete();
        });

        foreach (['notes', 'expenses', 'payments'] as $tableName) {
            Schema::table($tableName, function (Blueprint $table) {
                $table->date('task_occurrence_date')->nullable()->index();
            });
        }

        $this->collapseLegacySeries();
    }

    public function down(): void
    {
        DB::table('task_occurrence_exceptions')
            ->whereNotNull('legacy_task_id')
            ->orderBy('created_at')
            ->get()
            ->each(function ($exception): void {
                foreach (['notes', 'expenses', 'payments'] as $tableName) {
                    DB::table($tableName)
                        ->where('task_id', $exception->task_id)
                        ->whereDate('task_occurrence_date', $exception->occurrence_date)
                        ->update(['task_id' => $exception->legacy_task_id]);
                }
            });

        DB::table('tasks_main')->whereNotNull('collapsed_into_task_id')->update([
            'deleted_at' => null,
            'collapsed_into_task_id' => null,
        ]);

        foreach (['notes', 'expenses', 'payments'] as $tableName) {
            Schema::table($tableName, function (Blueprint $table) {
                $table->dropIndex($table->getTable().'_task_occurrence_date_index');
                $table->dropColumn('task_occurrence_date');
            });
        }

        Schema::dropIfExists('task_occurrence_exceptions');

        Schema::table('tasks_main', function (Blueprint $table) {
            $table->dropIndex(['recurrence_frequency']);
            $table->dropIndex(['recurrence_ends_on']);
            $table->dropIndex(['collapsed_into_task_id']);
            $table->dropColumn([
                'recurrence_frequency',
                'recurrence_interval',
                'recurrence_weekdays',
                'recurrence_ends_on',
                'recurrence_count',
                'collapsed_into_task_id',
            ]);
        });
    }

    private function collapseLegacySeries(): void
    {
        DB::table('task_groups')->orderBy('id')->get()->each(function ($group): void {
            $tasks = DB::table('tasks_main')
                ->where('task_group_id', $group->id)
                ->whereNull('deleted_at')
                ->orderBy('scheduled_date')
                ->orderBy('id')
                ->get();

            if ($tasks->count() < 2 || $tasks->pluck('scheduled_date')->unique()->count() !== $tasks->count()) {
                return;
            }

            $dates = $tasks->map(fn ($task) => Carbon::parse($task->scheduled_date)->startOfDay());
            [$frequency, $weekdays] = $this->inferPattern($dates->all());
            if ($frequency === null) {
                return;
            }

            $base = $tasks->first();
            DB::table('tasks_main')->where('id', $base->id)->update([
                'title' => $group->title,
                'recurrence_frequency' => $frequency,
                'recurrence_interval' => 1,
                'recurrence_weekdays' => $weekdays === null ? null : json_encode($weekdays),
                'recurrence_ends_on' => $dates->last()->toDateString(),
                'recurrence_count' => $tasks->count(),
            ]);

            foreach ($tasks as $task) {
                $occurrenceDate = Carbon::parse($task->scheduled_date)->toDateString();
                DB::table('task_occurrence_exceptions')->insert([
                    'id' => (string) Str::uuid(),
                    'task_id' => $base->id,
                    'occurrence_date' => $occurrenceDate,
                    'hour' => $task->hour,
                    'duration' => $task->duration,
                    'title' => $task->id === $base->id ? null : preg_replace('/\s+\d+$/', '', $task->title),
                    'info' => $task->info,
                    'due_date' => $task->due_date,
                    'status' => $task->status,
                    'completed_at' => $task->completed_at,
                    'legacy_task_id' => $task->id,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                foreach (['notes', 'expenses', 'payments'] as $tableName) {
                    DB::table($tableName)->where('task_id', $task->id)->update([
                        'task_id' => $base->id,
                        'task_occurrence_date' => $occurrenceDate,
                    ]);
                }

                if ($task->id !== $base->id) {
                    DB::table('tasks_main')->where('id', $task->id)->update([
                        'collapsed_into_task_id' => $base->id,
                        'deleted_at' => now(),
                    ]);
                }
            }
        });
    }

    private function inferPattern(array $dates): array
    {
        $differences = [];
        for ($index = 1; $index < count($dates); $index++) {
            $differences[] = $dates[$index - 1]->diffInDays($dates[$index]);
        }

        if (collect($differences)->every(fn ($days) => (int) $days === 1)) {
            return ['daily', null];
        }

        if (collect($dates)->every(fn (Carbon $date) => $date->isWeekday())
            && collect($differences)->every(fn ($days) => in_array((int) $days, [1, 3], true))) {
            return ['weekly', [1, 2, 3, 4, 5]];
        }

        if (collect($differences)->every(fn ($days) => (int) $days === 7)) {
            return ['weekly', [$dates[0]->isoWeekday()]];
        }

        $monthly = true;
        for ($index = 1; $index < count($dates); $index++) {
            $expected = $dates[0]->copy()->addMonthsNoOverflow($index);
            $expected->day = min($dates[0]->day, $expected->daysInMonth);
            if (! $expected->isSameDay($dates[$index])) {
                $monthly = false;
                break;
            }
        }

        return $monthly ? ['monthly', null] : [null, null];
    }
};
