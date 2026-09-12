<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Report extends Model
{
    use HasFactory;

    public $incrementing = false;
    protected $keyType = 'string';
    protected $fillable = ['id', 'user_id', 'description', 'screenshot_url', 'route', 'device_info', 'app_version', 'status'];

    protected static function booted(): void
    {
        static::creating(fn (self $report) => $report->id ??= (string) Str::uuid());
    }

    public function user() { return $this->belongsTo(User::class); }
    public function messages() { return $this->hasMany(ReportMessage::class); }

    public function screenshotPath(): string
    {
        $path = parse_url($this->screenshot_url, PHP_URL_PATH) ?: $this->screenshot_url;

        return ltrim(str_starts_with($path, '/storage/') ? substr($path, 9) : $path, '/');
    }
}
