<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('jobs_main', function (Blueprint $table) {
            if (! Schema::hasColumn('jobs_main', 'number')) {
                $table->integer('number')->nullable()->after('client_id');
            }
            if (! Schema::hasColumn('jobs_main', 'title')) {
                $table->string('title')->nullable()->after('number');
            }
            if (! Schema::hasColumn('jobs_main', 'info')) {
                $table->text('info')->nullable()->after('title');
            }
            if (! Schema::hasColumn('jobs_main', 'revenue')) {
                $table->decimal('revenue', 12, 2)->default(0)->after('work_status_id');
            }
            if (! Schema::hasColumn('jobs_main', 'expenses')) {
                $table->decimal('expenses', 12, 2)->default(0)->after('revenue');
            }
            if (! Schema::hasColumn('jobs_main', 'hour')) {
                $table->smallInteger('hour')->nullable()->after('date');
            }
            if (! Schema::hasColumn('jobs_main', 'duration')) {
                $table->smallInteger('duration')->nullable()->after('hour');
            }
        });
    }

    public function down(): void
    {
        Schema::table('jobs_main', function (Blueprint $table) {
            $table->dropColumn(['number', 'title', 'info', 'revenue', 'expenses', 'hour', 'duration']);
        });
    }
};
