<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->boolean('is_recurring')->default(false)->index();
            $table->string('recurrence_frequency')->nullable();
            $table->date('recurrence_ends_at')->nullable();
            $table->uuid('recurring_payment_id')->nullable()->index();
        });
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropColumn(['is_recurring', 'recurrence_frequency', 'recurrence_ends_at', 'recurring_payment_id']);
        });
    }
};
