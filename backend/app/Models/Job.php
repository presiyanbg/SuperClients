<?php

namespace App\Models;

use App\Enums\JobStatus;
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
        'job_priority_id',
        'number',
        'title',
        'info',
        'status',
        'completed_at',
        'scheduled_date',
        'due_date',
        'hour',
        'duration',
    ];

    protected $casts = [
        'scheduled_date' => 'date',
        'due_date' => 'date',
        'hour' => 'float',
        'duration' => 'float',
        'status' => JobStatus::class,
        'completed_at' => 'datetime',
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

        static::saving(function (self $job) {
            if (! $job->isDirty('status')) {
                return;
            }
            $job->completed_at = $job->status === JobStatus::Done ? now() : null;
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

    public function priority()
    {
        return $this->belongsTo(JobPriority::class, 'job_priority_id');
    }

    public function expenses()
    {
        return $this->hasMany(Expense::class);
    }

    public function payments()
    {
        return $this->hasMany(Payment::class);
    }

}
