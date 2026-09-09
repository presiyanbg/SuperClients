<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('jobs_main', function (Blueprint $table) {
            $table->uuid('job_group_id')->nullable()->after('client_id');
            $table->foreign('job_group_id')->references('id')->on('job_groups')->nullOnDelete();
            $table->index('job_group_id');
        });
    }

    public function down(): void
    {
        Schema::table('jobs_main', function (Blueprint $table) {
            $table->dropForeign(['job_group_id']);
            $table->dropIndex(['job_group_id']);
            $table->dropColumn('job_group_id');
        });
    }
};
