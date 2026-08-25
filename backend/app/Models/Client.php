<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Builder;

class Client extends Model
{
    use HasFactory, SoftDeletes;

    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'user_id',
        'client_status_id',
        'name',
        'email',
        'phone',
        'notes',
    ];

    protected static function booted()
    {
        static::addGlobalScope('owned', function (Builder $builder) {
            if (auth()->check()) {
                $builder->where('user_id', auth()->id());
            }
        });

        static::deleting(function ($client) {
            $client->jobs()->delete();
        });
    }

    public function jobs()
    {
        return $this->hasMany(Job::class);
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
