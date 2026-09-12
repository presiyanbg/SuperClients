<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->time('calendar_start_time')->default('08:00:00');
            $table->time('calendar_end_time')->default('17:00:00');
            $table->decimal('max_daily_work_hours', 4, 1)->default(8);
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'calendar_start_time',
                'calendar_end_time',
                'max_daily_work_hours',
            ]);
        });
    }
};
