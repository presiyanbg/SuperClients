<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Job extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'jobs_main';

    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'client_id',
        'number',
        'title',
        'info',
        'payment_status_id',
        'work_status_id',
        'revenue',
        'expenses',
        'date',
        'hour',
        'duration',
    ];

    protected $casts = [
        'date' => 'date',
        'revenue' => 'decimal:2',
        'expenses' => 'decimal:2',
        'hour' => 'integer',
        'duration' => 'integer',
    ];

    protected $appends = ['status'];

    public function client()
    {
        return $this->belongsTo(Client::class);
    }

    public function paymentStatus()
    {
        return $this->belongsTo(JobPaymentStatus::class);
    }

    public function workStatus()
    {
        return $this->belongsTo(JobWorkStatus::class);
    }

    public function expenses()
    {
        return $this->hasMany(Expense::class);
    }

    public function getStatusAttribute()
    {
        if ($this->workStatus) {
            return $this->workStatus->key;
        }

        if ($this->paymentStatus) {
            return $this->paymentStatus->key;
        }

        return null;
    }
}
