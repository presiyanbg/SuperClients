<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class ClientStatus extends Model
{
    public $incrementing = false;
    protected $keyType = 'string';
    protected $table = 'client_statuses';
    protected $fillable = ['id', 'key', 'label'];

    protected static function booted(): void
    {
        static::creating(function (self $status) {
            $status->id ??= (string) Str::uuid();
        });
    }
}
