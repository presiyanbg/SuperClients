<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class TaskWorkStatus extends Model
{
    public $incrementing = false;
    protected $keyType = 'string';
    protected $table = 'task_work_statuses';
    protected $fillable = ['id', 'key', 'label'];

    protected static function booted(): void
    {
        static::creating(function (self $status) {
            $status->id ??= (string) Str::uuid();
        });
    }
}
