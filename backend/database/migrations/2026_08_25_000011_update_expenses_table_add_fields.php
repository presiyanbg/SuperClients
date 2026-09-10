<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('expenses', function (Blueprint $table) {
            if (! Schema::hasColumn('expenses', 'job_id')) {
                $table->uuid('job_id')->nullable()->index()->after('user_id');
            }
            if (! Schema::hasColumn('expenses', 'label')) {
                $table->string('label')->nullable()->after('job_id');
            }
            if (! Schema::hasColumn('expenses', 'date')) {
                $table->date('date')->nullable()->after('label');
            }
            if (! Schema::hasColumn('expenses', 'category')) {
                $table->string('category')->nullable()->after('date');
            }
        });
    }

    public function down(): void
    {
        Schema::table('expenses', function (Blueprint $table) {
            $table->dropColumn(['job_id', 'label', 'date', 'category']);
        });
    }
};
