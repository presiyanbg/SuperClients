<?php

namespace App\Models;

use App\Enums\PaymentStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Str;

class Expense extends Model
{
    use HasFactory, SoftDeletes;

    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'user_id',
        'job_id',
        'status',
        'paid_at',
        'label',
        'amount',
        'date',
        'category',
        'billable',
        'markup',
        'rebill_paid',
        'payee',
        'incurred_at',
        'notes',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
        'date' => 'date',
        'billable' => 'boolean',
        'rebill_paid' => 'boolean',
        'incurred_at' => 'date',
        'status' => PaymentStatus::class,
        'paid_at' => 'datetime',
    ];

    protected static function booted()
    {
        static::creating(function (self $expense) {
            $expense->id ??= (string) Str::uuid();
        });

        static::addGlobalScope('owned', function (Builder $builder) {
            if (auth()->check()) {
                $builder->where('user_id', auth()->id());
            }
        });

        static::saving(function (self $expense) {
            if ($expense->isDirty('status')) {
                $expense->paid_at = $expense->status === PaymentStatus::Paid ? now() : null;
            }
        });
    }

    public function job()
    {
        return $this->belongsTo(Job::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
