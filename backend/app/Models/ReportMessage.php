<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class ReportMessage extends Model
{
    use HasFactory;

    public $incrementing = false;
    protected $keyType = 'string';
    protected $fillable = ['id', 'report_id', 'sender_id', 'message', 'read_at'];
    protected $casts = ['read_at' => 'datetime'];

    protected static function booted(): void
    {
        static::creating(fn (self $message) => $message->id ??= (string) Str::uuid());
    }

    public function report() { return $this->belongsTo(Report::class); }
    public function sender() { return $this->belongsTo(User::class, 'sender_id'); }
}
