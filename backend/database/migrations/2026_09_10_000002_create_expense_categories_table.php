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
        Schema::create('expense_categories', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->unsignedBigInteger('user_id')->index();
            $table->string('name');
            $table->unsignedInteger('sort_order')->default(0)->index();
            $table->timestamps();
            $table->unique(['user_id', 'name']);
        });

        $defaults = ['materials', 'travel', 'printing', 'software', 'other'];
        $now = now();

        foreach (DB::table('users')->pluck('id') as $userId) {
            foreach ($defaults as $index => $name) {
                DB::table('expense_categories')->insert([
                    'id' => (string) Str::uuid(),
                    'user_id' => $userId,
                    'name' => $name,
                    'sort_order' => $index,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }

            foreach (DB::table('expenses')
                ->where('user_id', $userId)
                ->whereNotNull('category')
                ->whereNotIn('category', $defaults)
                ->distinct()
                ->pluck('category') as $index => $name) {
                DB::table('expense_categories')->insert([
                    'id' => (string) Str::uuid(),
                    'user_id' => $userId,
                    'name' => $name,
                    'sort_order' => count($defaults) + $index,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }
        }

    }

    public function down(): void
    {
        Schema::dropIfExists('expense_categories');
    }
};
