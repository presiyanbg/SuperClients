<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Str;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'is_admin',
        'is_active',
        'subscription_status',
        'password_login_enabled',
        'calendar_start_time',
        'calendar_end_time',
        'max_daily_work_hours',
        'theme',
        'payment_nudges_enabled',
        'weekly_digest_enabled',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'password_login_enabled' => 'boolean',
            'is_admin' => 'boolean',
            'is_active' => 'boolean',
            'max_daily_work_hours' => 'float',
            'onboarding_completed_at' => 'datetime',
            'payment_nudges_enabled' => 'boolean',
            'weekly_digest_enabled' => 'boolean',
        ];
    }

    public function clients()
    {
        return $this->hasMany(Client::class);
    }

    public function oauthProviders()
    {
        return $this->hasMany(OauthProvider::class);
    }

    public function reports()
    {
        return $this->hasMany(Report::class);
    }

    public function reportMessages()
    {
        return $this->hasMany(ReportMessage::class, 'sender_id');
    }

    protected static function booted(): void
    {
        static::created(function (self $user) {
            foreach (['materials', 'travel', 'printing', 'software', 'other'] as $index => $name) {
                ExpenseCategory::create([
                    'id' => (string) Str::uuid(),
                    'user_id' => $user->id,
                    'name' => $name,
                    'sort_order' => $index,
                ]);
            }
        });
    }
}
