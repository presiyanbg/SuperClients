<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->boolean('payment_nudges_enabled')->default(true)->after('theme');
            $table->boolean('weekly_digest_enabled')->default(false)->after('payment_nudges_enabled');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['payment_nudges_enabled', 'weekly_digest_enabled']);
        });
    }
};
