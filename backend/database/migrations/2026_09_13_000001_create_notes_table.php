<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('notes', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('client_id')->index();
            // General notebook entries are intentionally not attached to a task.
            $table->uuid('task_id')->nullable()->index();
            $table->decimal('planned_time', 4, 1)->nullable();
            $table->decimal('actual_time_choice', 4, 1)->nullable();
            $table->string('was_time_as_planned')->nullable();
            $table->text('note_text')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->foreign('client_id')->references('id')->on('clients');
            $table->foreign('task_id')->references('id')->on('tasks_main')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notes');
    }
};
