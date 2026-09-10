<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('expenses', function (Blueprint $table) {
            $table->uuid('client_id')->nullable()->index()->after('user_id');
        });

        DB::table('expenses')
            ->whereNotNull('job_id')
            ->whereNull('client_id')
            ->orderBy('id')
            ->each(function (object $expense): void {
                $clientId = DB::table('jobs_main')
                    ->where('id', $expense->job_id)
                    ->value('client_id');

                if ($clientId) {
                    DB::table('expenses')
                        ->where('id', $expense->id)
                        ->update(['client_id' => $clientId]);
                }
            });
    }

    public function down(): void
    {
        Schema::table('expenses', function (Blueprint $table) {
            $table->dropIndex(['client_id']);
            $table->dropColumn('client_id');
        });
    }
};
