<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * A client archive represents archiving its active working records. Copy
     * the client's timestamp so restoring the client can restore only records
     * archived as part of that client archive, not independently archived ones.
     */
    public function up(): void
    {
        DB::table('clients')
            ->whereNull('deleted_at')
            ->whereNotNull('archived_at')
            ->select(['id', 'archived_at'])
            ->orderBy('id')
            ->each(function (object $client): void {
                foreach (['tasks_main', 'expenses', 'payments'] as $table) {
                    DB::table($table)
                        ->where('client_id', $client->id)
                        ->whereNull('deleted_at')
                        ->whereNull('archived_at')
                        ->update([
                            'archived_at' => $client->archived_at,
                            'updated_at' => now(),
                        ]);
                }
            });
    }

    public function down(): void
    {
        // The original archive relationship cannot be reconstructed safely.
    }
};
