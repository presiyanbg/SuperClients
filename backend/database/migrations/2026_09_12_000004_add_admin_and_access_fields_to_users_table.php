<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->boolean('is_admin')->default(false)->index()->after('password');
            $table->boolean('is_active')->default(true)->index()->after('is_admin');
            // This is an access-gate placeholder until subscription billing is integrated.
            $table->string('subscription_status')->default('unconfigured')->index()->after('is_active');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['is_admin', 'is_active', 'subscription_status']);
        });
    }
};
