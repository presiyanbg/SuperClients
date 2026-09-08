<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class JobPaymentStatus extends Model
{
    public $incrementing = false;
    protected $keyType = 'string';
    protected $table = 'job_payment_statuses';
    protected $fillable = ['id', 'key', 'label'];

    protected static function booted(): void
    {
        static::creating(function (self $status) {
            $status->id ??= (string) Str::uuid();
        });
    }
}
