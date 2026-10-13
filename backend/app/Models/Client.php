<?php

namespace App\Models;

use App\Models\Concerns\Archivable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\HasMany;
use App\Enums\TaskStatus;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;

class Client extends Model
{
    use Archivable, HasFactory, SoftDeletes;

    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'user_id',
        'client_status_id',
        'color',
        'name',
        'email',
        'phone',
        'about',
    ];

    protected $casts = [
        'archived_at' => 'datetime',
    ];

    protected static function booted()
    {
        static::creating(function (self $client) {
            $client->id ??= (string) Str::uuid();

            if ($client->color === null) {
                $usedColors = static::withoutGlobalScopes()
                    ->withTrashed()
                    ->where('user_id', $client->user_id)
                    ->pluck('color')
                    ->flip();

                $color = 0;
                while ($usedColors->has($color)) {
                    $color++;
                }
                $client->color = $color;
            }
        });

        static::addGlobalScope('owned', function (Builder $builder) {
            if (auth()->check()) {
                $builder->where('user_id', auth()->id());
            }
        });

        static::forceDeleting(function (self $client) {
            // Soft-deleting children leaves their foreign keys in place. Clear
            // every client-owned record before removing the client row so an
            // archived client can be permanently deleted on every database.
            DB::table('notes')->where('client_id', $client->id)->delete();
            DB::table('tasks_main')->where('client_id', $client->id)->delete();
            DB::table('expenses')->where('client_id', $client->id)->delete();
            DB::table('payments')->where('client_id', $client->id)->delete();
        });

        static::deleting(function ($client) {
            $client->tasks()->delete();
            Expense::where('client_id', $client->id)->delete();
            $client->payments()->withoutGlobalScopes()->delete();
        });
    }

    public function tasks()
    {
        return $this->hasMany(Task::class);
    }

    public function notebookEntries()
    {
        return $this->hasMany(Note::class);
    }

    public function completedTasksWithTimingReflections()
    {
        return $this->tasks()
            ->where('status', TaskStatus::Done->value)
            ->whereHas('notes', fn (Builder $query) => $query
                ->whereNotNull('planned_time')
                ->whereNotNull('actual_time_choice'));
    }

    public function scopeWithTimeDreamerStats(Builder $query): Builder
    {
        return $query->withCount([
            'notebookEntries as timed_completed_tasks_count' => fn (Builder $query) => $this->completedTimingNotes($query),
            'notebookEntries as overrun_timed_completed_tasks_count' => fn (Builder $query) => $this->completedTimingNotes($query)
                ->whereColumn('actual_time_choice', '>', 'planned_time'),
        ]);
    }

    public function loadTimeDreamerStats(): self
    {
        return $this->loadCount([
            'notebookEntries as timed_completed_tasks_count' => fn (Builder $query) => $this->completedTimingNotes($query),
            'notebookEntries as overrun_timed_completed_tasks_count' => fn (Builder $query) => $this->completedTimingNotes($query)
                ->whereColumn('actual_time_choice', '>', 'planned_time'),
        ]);
    }

    private function completedTimingNotes(Builder $query): Builder
    {
        return $query
            ->whereNotNull('planned_time')
            ->whereNotNull('actual_time_choice')
            ->where(function (Builder $notes): void {
                $notes->where(function (Builder $single): void {
                    $single->whereNull('task_occurrence_date')
                        ->whereHas('task', fn (Builder $tasks) => $tasks->where('status', TaskStatus::Done->value));
                })->orWhereExists(function ($exceptions): void {
                    $exceptions->selectRaw('1')
                        ->from('task_occurrence_exceptions')
                        ->whereColumn('task_occurrence_exceptions.task_id', 'notes.task_id')
                        ->whereColumn('task_occurrence_exceptions.occurrence_date', 'notes.task_occurrence_date')
                        ->where('task_occurrence_exceptions.status', TaskStatus::Done->value)
                        ->where('task_occurrence_exceptions.is_deleted', false)
                        ->where('task_occurrence_exceptions.is_skipped', false);
                });
            });
    }

    public function scopeWithClientDetails(Builder $query): Builder
    {
        return $query->with([
            'status',
            'payments' => fn (HasMany $payments) => $payments
                ->orderByDesc('date')
                ->orderByDesc('created_at')
                ->limit(3),
            'expenses' => fn (HasMany $expenses) => $expenses
                ->orderByDesc('date')
                ->orderByDesc('created_at')
                ->limit(3),
        ]);
    }

    public function loadClientDetails(): self
    {
        return $this->load([
            'status',
            'payments' => fn (HasMany $payments) => $payments
                ->orderByDesc('date')
                ->orderByDesc('created_at')
                ->limit(3),
            'expenses' => fn (HasMany $expenses) => $expenses
                ->orderByDesc('date')
                ->orderByDesc('created_at')
                ->limit(3),
        ]);
    }

    public function payments()
    {
        return $this->hasMany(Payment::class);
    }

    public function expenses()
    {
        return $this->hasMany(Expense::class);
    }

    public function status()
    {
        return $this->belongsTo(ClientStatus::class, 'client_status_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
