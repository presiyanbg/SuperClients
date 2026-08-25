<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ExpenseStatus extends Model
{
    public $incrementing = false;
    protected $keyType = 'string';
    protected $table = 'expense_statuses';
    protected $fillable = ['id', 'key', 'label'];
}
