<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('oauth_providers', function (Blueprint $table) {
            $table->string('provider_user_id')->nullable()->after('provider_id');
        });

        DB::table('oauth_providers')->update([
            'provider_user_id' => DB::raw('provider_id'),
        ]);

        $driver = Schema::getConnection()->getDriverName();
        if ($driver === 'pgsql') {
            DB::statement('DROP INDEX IF EXISTS oauth_providers_user_provider_provider_id_unique');
            DB::statement('CREATE UNIQUE INDEX oauth_providers_provider_provider_user_id_active_unique ON oauth_providers (provider, provider_user_id) WHERE deleted_at IS NULL');
        }

        if ($driver === 'sqlite') {
            DB::statement('CREATE UNIQUE INDEX oauth_providers_provider_provider_user_id_active_unique ON oauth_providers (provider, provider_user_id) WHERE deleted_at IS NULL');
        }
    }

    public function down(): void
    {
        $driver = Schema::getConnection()->getDriverName();
        if (in_array($driver, ['pgsql', 'sqlite'], true)) {
            DB::statement('DROP INDEX IF EXISTS oauth_providers_provider_provider_user_id_active_unique');
        }

        Schema::table('oauth_providers', function (Blueprint $table) {
            $table->dropColumn('provider_user_id');
        });
    }
};
