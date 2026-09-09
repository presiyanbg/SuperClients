<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasColumn('jobs_main', 'payment_status_id')) {
            Schema::table('jobs_main', function (Blueprint $table) {
                $table->dropColumn('payment_status_id');
            });
        }

        Schema::dropIfExists('job_payment_statuses');
    }

    public function down(): void
    {
        Schema::create('job_payment_statuses', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('key')->unique();
            $table->string('label');
            $table->timestamps();
        });

        Schema::table('jobs_main', function (Blueprint $table) {
            $table->uuid('payment_status_id')->nullable()->index();
        });
    }
};
