<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tasks_main', function (Blueprint $table) {
            $table->decimal('hour', 6, 4)->nullable()->change();
        });
        Schema::table('moments', function (Blueprint $table) {
            $table->decimal('hour', 6, 4)->nullable()->change();
        });
        Schema::table('task_occurrence_exceptions', function (Blueprint $table) {
            $table->decimal('hour', 6, 4)->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('tasks_main', function (Blueprint $table) {
            $table->decimal('hour', 4, 1)->nullable()->change();
        });
        Schema::table('moments', function (Blueprint $table) {
            $table->decimal('hour', 4, 1)->nullable()->change();
        });
        Schema::table('task_occurrence_exceptions', function (Blueprint $table) {
            $table->decimal('hour', 4, 2)->nullable()->change();
        });
    }
};
