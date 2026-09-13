<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Str;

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
        'about',
    ];

    protected static function booted()
    {
        static::creating(function (self $client) {
            $client->id ??= (string) Str::uuid();
        });

        static::addGlobalScope('owned', function (Builder $builder) {
            if (auth()->check()) {
                $builder->where('user_id', auth()->id());
            }
        });

        static::deleting(function ($client) {
            $client->tasks()->delete();
            Expense::where('client_id', $client->id)->delete();
            $client->payments()->withoutGlobalScopes()->delete();
        });
    }

    public function tasks()
    {
        return $this->hasMany(Task::class);
    }

    public function notebookEntries()
    {
        return $this->hasMany(Note::class);
    }

    public function payments()
    {
        return $this->hasMany(Payment::class);
    }

    public function expenses()
    {
        return $this->hasManyThrough(Expense::class, Task::class);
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
