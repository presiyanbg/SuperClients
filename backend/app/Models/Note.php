<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;
use LogicException;

class Note extends Model
{
    public const UPDATED_AT = null;

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'client_id',
        'task_id',
        'task_occurrence_date',
        'planned_time',
        'actual_time_choice',
        'was_time_as_planned',
        'note_text',
    ];

    protected $casts = [
        'planned_time' => 'float',
        'actual_time_choice' => 'float',
        'task_occurrence_date' => 'date',
    ];

    protected static function booted(): void
    {
        static::creating(function (self $note) {
            $note->id ??= (string) Str::uuid();
        });

        static::addGlobalScope('owned', function (Builder $builder) {
            if (auth()->check()) {
                $builder->whereHas('client', fn (Builder $query) => $query->where('user_id', auth()->id()));
            }
        });

        static::updating(function () {
            throw new LogicException('Notes are immutable.');
        });
    }

    public function client()
    {
        return $this->belongsTo(Client::class);
    }

    public function task()
    {
        return $this->belongsTo(Task::class)->withTrashed();
    }
}
