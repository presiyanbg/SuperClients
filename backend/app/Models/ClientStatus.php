<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Str;

class ClientStatus extends Model
{
    use SoftDeletes;
    public $incrementing = false;
    protected $keyType = 'string';
    protected $table = 'client_statuses';
    protected $fillable = ['id', 'user_id', 'name', 'sort_order'];

    protected static function booted(): void
    {
        static::creating(function (self $status) {
            $status->id ??= (string) Str::uuid();
            // Kept only for compatibility with the pre-overhaul table. The public
            // API exclusively exposes the per-user name and sort order.
            $status->key ??= Str::slug($status->name ?: 'status') . '-' . $status->id;
            $status->label ??= $status->name;
        });

        static::addGlobalScope('owned', function (Builder $builder) {
            if (auth()->check()) {
                $builder->where('user_id', auth()->id());
            }
        });
    }

    public function clients()
    {
        return $this->hasMany(Client::class);
    }
}
