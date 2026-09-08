<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('jobs_main', function (Blueprint $table) {
            $table->date('start_date')->nullable()->after('date');
            $table->time('start_time')->nullable()->after('start_date');
            $table->date('finish_date')->nullable()->after('start_time');
            $table->time('finish_time')->nullable()->after('finish_date');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('jobs_main', function (Blueprint $table) {
            //
        });
    }
};
