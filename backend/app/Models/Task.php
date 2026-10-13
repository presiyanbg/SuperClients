<?php

namespace App\Models;

use App\Enums\TaskStatus;
use App\Models\Concerns\Archivable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

use Illuminate\Database\Eloquent\Model;

class Task extends Model
{
    use Archivable, HasFactory, SoftDeletes;

    protected $table = 'tasks_main';

    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'client_id',
        'task_priority_id',
        'number',
        'title',
        'info',
        'status',
        'completed_at',
        'scheduled_date',
        'due_date',
        'hour',
        'duration',
        'recurrence_frequency',
        'recurrence_interval',
        'recurrence_weekdays',
        'recurrence_ends_on',
        'recurrence_count',
    ];

    protected $casts = [
        'scheduled_date' => 'date',
        'due_date' => 'date',
        'hour' => 'float',
        'duration' => 'float',
        'status' => TaskStatus::class,
        'completed_at' => 'datetime',
        'archived_at' => 'datetime',
        'recurrence_weekdays' => 'array',
        'recurrence_ends_on' => 'date',
        'recurrence_interval' => 'integer',
        'recurrence_count' => 'integer',
    ];

    protected static function booted()
    {
        static::creating(function (self $task) {
            $task->id ??= (string) Str::uuid();
        });

        static::addGlobalScope('owned', function (Builder $builder) {
            if (auth()->check()) {
                $builder->whereHas('client', function ($q) {
                    $q->where('user_id', auth()->id());
                });
            }
        });

        static::saving(function (self $task) {
            if (! $task->isDirty('status')) {
                return;
            }
            $task->completed_at = $task->status === TaskStatus::Done ? now() : null;
        });
    }

    public function setAttribute($key, $value)
    {
        return parent::setAttribute($key === 'date' ? 'scheduled_date' : $key, $value);
    }

    public function getDateAttribute()
    {
        return $this->getAttribute('scheduled_date');
    }


    public function client()
    {
        return $this->belongsTo(Client::class);
    }

    public function priority()
    {
        return $this->belongsTo(TaskPriority::class, 'task_priority_id');
    }

    public function expenses()
    {
        return $this->hasMany(Expense::class);
    }

    public function payments()
    {
        return $this->hasMany(Payment::class);
    }

    public function notes()
    {
        return $this->hasMany(Note::class);
    }

    public function occurrenceExceptions()
    {
        return $this->hasMany(TaskOccurrenceException::class);
    }

}
