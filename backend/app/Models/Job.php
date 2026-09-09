<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

use Illuminate\Database\Eloquent\Model;

class Job extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'jobs_main';

    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'client_id',
        'job_group_id',
        'number',
        'title',
        'info',
        'work_status_id',
        'scheduled_date',
        'due_date',
        'hour',
        'duration',
    ];

    protected $casts = [
        'scheduled_date' => 'date',
        'due_date' => 'date',
        'hour' => 'integer',
        'duration' => 'integer',
    ];

    protected static function booted()
    {
        static::creating(function (self $job) {
            $job->id ??= (string) Str::uuid();
        });

        static::addGlobalScope('owned', function (Builder $builder) {
            if (auth()->check()) {
                $builder->whereHas('client', function ($q) {
                    $q->where('user_id', auth()->id());
                });
            }
        });
    }

    public function setAttribute($key, $value)
    {
        return parent::setAttribute($key === 'date' ? 'scheduled_date' : $key, $value);
    }

    public function getDateAttribute()
    {
        return $this->getAttribute('scheduled_date');
    }


    public function client()
    {
        return $this->belongsTo(Client::class);
    }

    public function group()
    {
        return $this->belongsTo(JobGroup::class, 'job_group_id');
    }

    public function workStatus()
    {
        return $this->belongsTo(JobWorkStatus::class);
    }

    public function expenses()
    {
        return $this->hasMany(Expense::class);
    }

    public function payments()
    {
        return $this->hasMany(Payment::class);
    }

    public function getStatusAttribute()
    {
        if ($this->workStatus) {
            return $this->workStatus->key;
        }

        return null;
    }
}
