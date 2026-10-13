<?php

namespace App\Models;

use App\Enums\PaymentStatus;
use App\Models\Concerns\Archivable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class Payment extends Model
{
    use Archivable, SoftDeletes;

    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'user_id',
        'client_id',
        'task_id',
        'task_occurrence_date',
        'label',
        'amount',
        'date',
        'status',
        'paid_at',
        'notes',
        'paid',
        'is_recurring',
        'recurrence_frequency',
        'recurrence_ends_at',
        'recurring_payment_id',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
        'date' => 'date',
        'task_occurrence_date' => 'date',
        'status' => PaymentStatus::class,
        'paid_at' => 'datetime',
        'archived_at' => 'datetime',
        'is_recurring' => 'boolean',
        'recurrence_ends_at' => 'date',
    ];

    protected static function booted(): void
    {
        static::creating(function (self $payment) {
            $payment->id ??= (string) Str::uuid();
            $payment->user_id ??= $payment->client?->user_id;
            if (array_key_exists('paid', $payment->getAttributes()) && ! $payment->isDirty('status')) {
                $payment->status = $payment->getAttributes()['paid'] ? PaymentStatus::Paid : PaymentStatus::Due;
            }
        });

        static::addGlobalScope('owned', function (Builder $builder) {
            if (auth()->check()) {
                $builder->where('user_id', auth()->id());
            }
        });

        static::saving(function (self $payment) {
            if ($payment->isDirty('status')) {
                $payment->paid_at = $payment->status === PaymentStatus::Paid ? now() : null;
            }
        });
    }

    public function client()
    {
        return $this->belongsTo(Client::class);
    }

    public function getPaidAttribute(): bool
    {
        return $this->status === PaymentStatus::Paid;
    }

    public function task()
    {
        return $this->belongsTo(Task::class);
    }

    public function recurringPayment()
    {
        return $this->belongsTo(self::class, 'recurring_payment_id');
    }
}
