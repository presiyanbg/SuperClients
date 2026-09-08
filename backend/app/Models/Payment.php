<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class Payment extends Model
{
    use SoftDeletes;

    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'client_id',
        'job_id',
        'label',
        'amount',
        'date',
        'paid',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
        'date' => 'date',
        'paid' => 'boolean',
    ];

    protected static function booted(): void
    {
        static::creating(function (self $payment) {
            $payment->id ??= (string) Str::uuid();
        });

        static::addGlobalScope('owned', function (Builder $builder) {
            if (auth()->check()) {
                $builder->whereHas('client', function (Builder $query) {
                    $query->where('user_id', auth()->id());
                });
            }
        });
    }

    public function client()
    {
        return $this->belongsTo(Client::class);
    }

    public function job()
    {
        return $this->belongsTo(Job::class);
    }
}
