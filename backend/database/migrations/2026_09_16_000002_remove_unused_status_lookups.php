<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tasks_main', function (Blueprint $table) {
            $table->dropIndex('jobs_main_work_status_id_index');
            $table->dropColumn('work_status_id');
        });

        Schema::dropIfExists('expense_statuses');
        Schema::dropIfExists('task_work_statuses');
    }

    public function down(): void
    {
        Schema::create('expense_statuses', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('key')->unique();
            $table->string('label');
            $table->timestamps();
        });

        Schema::create('task_work_statuses', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('key')->unique();
            $table->string('label');
            $table->timestamps();
        });

        Schema::table('tasks_main', function (Blueprint $table) {
            $table->uuid('work_status_id')->nullable()->index();
        });
    }
};
