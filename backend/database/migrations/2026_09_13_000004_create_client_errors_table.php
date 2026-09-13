<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('client_errors', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('source', 32);
            $table->string('message', 2000);
            $table->unsignedSmallInteger('status')->nullable();
            $table->string('method', 10)->nullable();
            $table->string('api_path', 2048)->nullable();
            $table->string('route', 2048)->nullable();
            $table->text('stack')->nullable();
            $table->json('context')->nullable();
            $table->string('user_agent', 1000)->nullable();
            $table->timestamps();

            $table->index(['created_at', 'source']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('client_errors');
    }
};
