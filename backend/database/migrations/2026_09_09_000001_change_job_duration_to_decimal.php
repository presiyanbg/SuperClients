<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('jobs_main', function (Blueprint $table) {
            $table->decimal('duration', 4, 1)->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('jobs_main', function (Blueprint $table) {
            $table->unsignedSmallInteger('duration')->nullable()->change();
        });
    }
};
