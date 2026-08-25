<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('oauth_providers', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->unsignedBigInteger('user_id')->index();
            $table->string('provider');
            $table->string('provider_id');
            $table->string('access_token')->nullable();
            $table->string('refresh_token')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->softDeletes();
            $table->timestamps();
        });

        // Partial unique index for postgres to ignore soft deleted rows
        if (Schema::getConnection()->getDriverName() === 'pgsql') {
            \DB::statement('CREATE UNIQUE INDEX oauth_providers_user_provider_provider_id_unique ON oauth_providers (user_id, provider, provider_id) WHERE deleted_at IS NULL');
        }
    }

    public function down(): void
    {
        if (Schema::getConnection()->getDriverName() === 'pgsql') {
            \DB::statement('DROP INDEX IF EXISTS oauth_providers_user_provider_provider_id_unique');
        }
        Schema::dropIfExists('oauth_providers');
    }
};
