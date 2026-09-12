<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $isSqlite = Schema::getConnection()->getDriverName() === 'sqlite';

        Schema::rename('job_groups', 'task_groups');
        Schema::rename('job_priorities', 'task_priorities');

        if (Schema::hasTable('job_work_statuses')) {
            Schema::rename('job_work_statuses', 'task_work_statuses');
        }

        if (Schema::hasTable('job_payment_statuses')) {
            Schema::rename('job_payment_statuses', 'task_payment_statuses');
        }

        Schema::rename('jobs_main', 'tasks_main');

        if (! $isSqlite) {
            Schema::table('tasks_main', function (Blueprint $table) {
                $table->dropForeign('jobs_main_job_group_id_foreign');
                $table->dropForeign('jobs_main_job_priority_id_foreign');
            });
        }

        Schema::table('tasks_main', function (Blueprint $table) {
            $table->dropIndex('jobs_main_job_group_id_index');
            $table->dropIndex('jobs_main_job_priority_id_index');
            $table->renameColumn('job_group_id', 'task_group_id');
            $table->renameColumn('job_priority_id', 'task_priority_id');
        });

        Schema::table('tasks_main', function (Blueprint $table) use ($isSqlite) {
            $table->index('task_group_id');
            $table->index('task_priority_id');
            if (! $isSqlite) {
                $table->foreign('task_group_id')->references('id')->on('task_groups')->nullOnDelete();
                $table->foreign('task_priority_id')->references('id')->on('task_priorities');
            }
        });

        foreach (['expenses', 'payments'] as $tableName) {
            Schema::table($tableName, function (Blueprint $table) use ($tableName) {
                $table->dropIndex("{$tableName}_job_id_index");
                $table->renameColumn('job_id', 'task_id');
                $table->index('task_id');
            });
        }
    }

    public function down(): void
    {
        $isSqlite = Schema::getConnection()->getDriverName() === 'sqlite';

        foreach (['expenses', 'payments'] as $tableName) {
            Schema::table($tableName, function (Blueprint $table) use ($tableName) {
                $table->dropIndex("{$tableName}_task_id_index");
                $table->renameColumn('task_id', 'job_id');
                $table->index('job_id');
            });
        }

        if (! $isSqlite) {
            Schema::table('tasks_main', function (Blueprint $table) {
                $table->dropForeign('tasks_main_task_group_id_foreign');
                $table->dropForeign('tasks_main_task_priority_id_foreign');
            });
        }

        Schema::table('tasks_main', function (Blueprint $table) {
            $table->dropIndex('tasks_main_task_group_id_index');
            $table->dropIndex('tasks_main_task_priority_id_index');
            $table->renameColumn('task_group_id', 'job_group_id');
            $table->renameColumn('task_priority_id', 'job_priority_id');
        });

        if (Schema::hasTable('task_payment_statuses')) {
            Schema::rename('task_payment_statuses', 'job_payment_statuses');
        }

        if (Schema::hasTable('task_work_statuses')) {
            Schema::rename('task_work_statuses', 'job_work_statuses');
        }

        Schema::rename('task_priorities', 'job_priorities');
        Schema::rename('task_groups', 'job_groups');
        Schema::rename('tasks_main', 'jobs_main');

        Schema::table('jobs_main', function (Blueprint $table) use ($isSqlite) {
            $table->index('job_group_id');
            $table->index('job_priority_id');
            if (! $isSqlite) {
                $table->foreign('job_group_id')->references('id')->on('job_groups')->nullOnDelete();
                $table->foreign('job_priority_id')->references('id')->on('job_priorities');
            }
        });
    }
};
