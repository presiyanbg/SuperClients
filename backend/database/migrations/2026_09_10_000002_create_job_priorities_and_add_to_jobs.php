<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('job_priorities', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->unsignedBigInteger('user_id')->index();
            $table->string('name');
            $table->unsignedInteger('sort_order')->default(0)->index();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::table('jobs_main', function (Blueprint $table) {
            $table->uuid('job_priority_id')->nullable()->index();
            $table->foreign('job_priority_id')->references('id')->on('job_priorities');
        });

        $now = now();
        foreach (DB::table('clients')->select('user_id')->distinct()->pluck('user_id') as $userId) {
            $priorities = [];
            foreach (['Low', 'Medium', 'High'] as $sortOrder => $name) {
                $id = (string) Str::uuid();
                DB::table('job_priorities')->insert([
                    'id' => $id,
                    'user_id' => $userId,
                    'name' => $name,
                    'sort_order' => $sortOrder,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
                $priorities[$name] = $id;
            }

            DB::table('jobs_main')
                ->whereIn('client_id', DB::table('clients')->where('user_id', $userId)->select('id'))
                ->update(['job_priority_id' => $priorities['Low']]);
        }
    }

    public function down(): void
    {
        Schema::table('jobs_main', function (Blueprint $table) {
            $table->dropForeign(['job_priority_id']);
            $table->dropColumn('job_priority_id');
        });

        Schema::dropIfExists('job_priorities');
    }
};
