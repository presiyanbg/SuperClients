<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Clients, tasks, expenses and payments are the user-owned records with
     * existing destructive soft-delete support. archived_at is their separate,
     * reversible archive state.
     */
    public function up(): void
    {
        foreach (['clients', 'tasks_main', 'expenses', 'payments'] as $tableName) {
            Schema::table($tableName, function (Blueprint $table): void {
                $table->timestamp('archived_at')->nullable()->index();
            });
        }
    }

    public function down(): void
    {
        foreach (['clients', 'tasks_main', 'expenses', 'payments'] as $tableName) {
            Schema::table($tableName, function (Blueprint $table): void {
                $table->dropColumn('archived_at');
            });
        }
    }
};
