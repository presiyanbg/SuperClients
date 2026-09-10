<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $columns = collect(['billable', 'markup', 'rebill_paid'])
            ->filter(fn (string $column) => Schema::hasColumn('expenses', $column))
            ->all();

        if ($columns !== []) {
            Schema::table('expenses', function (Blueprint $table) use ($columns) {
                $table->dropColumn($columns);
            });
        }
    }

    public function down(): void
    {
        Schema::table('expenses', function (Blueprint $table) {
            $table->boolean('billable')->default(true);
            $table->integer('markup')->nullable();
            $table->boolean('rebill_paid')->default(false);
        });
    }
};
