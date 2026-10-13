<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tasks_main', function (Blueprint $table) {
            $table->decimal('duration', 6, 4)->nullable()->change();
        });

        Schema::table('notes', function (Blueprint $table) {
            $table->decimal('planned_time', 8, 4)->nullable()->change();
            $table->decimal('actual_time_choice', 8, 4)->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('tasks_main', function (Blueprint $table) {
            $table->decimal('duration', 4, 1)->nullable()->change();
        });

        Schema::table('notes', function (Blueprint $table) {
            $table->decimal('planned_time', 4, 1)->nullable()->change();
            $table->decimal('actual_time_choice', 4, 1)->nullable()->change();
        });
    }
};
