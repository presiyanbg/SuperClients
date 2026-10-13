<?php

namespace App\Models;

use App\Enums\TaskStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class TaskOccurrenceException extends Model
{
    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'id', 'task_id', 'occurrence_date', 'moved_to_date', 'hour', 'duration',
        'title', 'info', 'due_date', 'status', 'completed_at', 'is_deleted', 'is_skipped',
    ];

    protected $casts = [
        'occurrence_date' => 'date',
        'moved_to_date' => 'date',
        'due_date' => 'date',
        'hour' => 'float',
        'duration' => 'float',
        'status' => TaskStatus::class,
        'completed_at' => 'datetime',
        'is_deleted' => 'boolean',
        'is_skipped' => 'boolean',
    ];

    protected static function booted(): void
    {
        static::creating(fn (self $exception) => $exception->id ??= (string) Str::uuid());
    }

    public function task()
    {
        return $this->belongsTo(Task::class);
    }
}
