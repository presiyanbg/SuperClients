<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('clients', function (Blueprint $table) {
            $table->unsignedInteger('color')->nullable()->after('client_status_id');
        });

        $nextColors = [];
        DB::table('clients')->orderBy('user_id')->orderBy('created_at')->orderBy('id')
            ->get(['id', 'user_id'])
            ->each(function (object $client) use (&$nextColors) {
                $nextColors[$client->user_id] = ($nextColors[$client->user_id] ?? 0) + 1;
                DB::table('clients')->where('id', $client->id)->update([
                    'color' => $nextColors[$client->user_id] - 1,
                ]);
            });

        Schema::table('clients', function (Blueprint $table) {
            $table->unsignedInteger('color')->nullable(false)->change();
            $table->unique(['user_id', 'color']);
        });
    }

    public function down(): void
    {
        Schema::table('clients', function (Blueprint $table) {
            $table->dropUnique(['user_id', 'color']);
            $table->dropColumn('color');
        });
    }
};
