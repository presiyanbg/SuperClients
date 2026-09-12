<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class TaskPriority extends Model
{
    use SoftDeletes;

    public $incrementing = false;
    protected $keyType = 'string';
    protected $fillable = ['id', 'user_id', 'name', 'sort_order'];

    protected static function booted(): void
    {
        static::creating(function (self $priority) {
            $priority->id ??= (string) Str::uuid();
        });

        static::addGlobalScope('owned', function (Builder $builder) {
            if (auth()->check()) {
                $builder->where('user_id', auth()->id());
            }
        });
    }

    public function tasks()
    {
        return $this->hasMany(Task::class);
    }
}
