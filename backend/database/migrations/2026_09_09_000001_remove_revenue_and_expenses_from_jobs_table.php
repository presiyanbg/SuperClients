<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $columns = array_filter([
            Schema::hasColumn('jobs_main', 'revenue') ? 'revenue' : null,
            Schema::hasColumn('jobs_main', 'expenses') ? 'expenses' : null,
        ]);

        if ($columns) {
            Schema::table('jobs_main', function (Blueprint $table) use ($columns) {
                $table->dropColumn($columns);
            });
        }
    }

    public function down(): void
    {
        Schema::table('jobs_main', function (Blueprint $table) {
            if (! Schema::hasColumn('jobs_main', 'revenue')) {
                $table->decimal('revenue', 12, 2)->default(0);
            }
            if (! Schema::hasColumn('jobs_main', 'expenses')) {
                $table->decimal('expenses', 12, 2)->default(0);
            }
        });
    }
};
