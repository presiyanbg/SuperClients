<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class JobPaymentStatus extends Model
{
    public $incrementing = false;
    protected $keyType = 'string';
    protected $table = 'job_payment_statuses';
    protected $fillable = ['id', 'key', 'label'];
}
