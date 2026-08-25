<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class JobWorkStatus extends Model
{
    public $incrementing = false;
    protected $keyType = 'string';
    protected $table = 'job_work_statuses';
    protected $fillable = ['id', 'key', 'label'];
}
