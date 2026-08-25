<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ClientStatus extends Model
{
    public $incrementing = false;
    protected $keyType = 'string';
    protected $table = 'client_statuses';
    protected $fillable = ['id', 'key', 'label'];
}
