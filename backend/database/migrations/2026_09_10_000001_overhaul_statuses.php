<?php

use App\Enums\JobStatus;
use App\Enums\PaymentStatus;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('jobs_main', function (Blueprint $table) {
            $table->string('status')->default(JobStatus::NotStarted->value)->index();
            $table->timestamp('completed_at')->nullable();
        });

        Schema::table('expenses', function (Blueprint $table) {
            $table->string('status')->default(PaymentStatus::Due->value)->index();
            $table->timestamp('paid_at')->nullable();
        });

        Schema::table('payments', function (Blueprint $table) {
            $table->unsignedBigInteger('user_id')->nullable()->index();
            $table->string('status')->default(PaymentStatus::Due->value)->index();
            $table->timestamp('paid_at')->nullable();
            $table->text('notes')->nullable();
        });

        Schema::table('client_statuses', function (Blueprint $table) {
            $table->unsignedBigInteger('user_id')->nullable()->index();
            $table->string('name')->nullable();
            $table->unsignedInteger('sort_order')->default(0)->index();
            $table->softDeletes();
        });

        // Legacy lookup rows were global. Clone each referenced value for each owner,
        // then repoint clients so no account can see another account's statuses.
        $now = now();
        foreach (DB::table('clients')->select('user_id')->distinct()->pluck('user_id') as $userId) {
            $clientRows = DB::table('clients')->where('user_id', $userId)->get();
            $legacyIds = $clientRows->pluck('client_status_id')->filter()->unique()->values();
            $legacy = $legacyIds->isEmpty()
                ? collect()
                : DB::table('client_statuses')->whereIn('id', $legacyIds)->get();
            $defaults = $legacy->isEmpty()
                ? collect([['name' => 'Lead'], ['name' => 'Active'], ['name' => 'Inactive']])
                : $legacy->map(fn ($status) => ['name' => $status->name ?: $status->label]);
            $created = [];
            foreach ($defaults->values() as $index => $status) {
                $id = (string) Str::uuid();
                DB::table('client_statuses')->insert([
                    'id' => $id, 'user_id' => $userId, 'name' => $status['name'],
                    'key' => Str::slug($status['name']) . '-' . $userId . '-' . $index,
                    'label' => $status['name'], 'sort_order' => $index,
                    'created_at' => $now, 'updated_at' => $now,
                ]);
                $created[$status['name']] = $id;
            }
            foreach ($clientRows as $client) {
                $old = $legacy->firstWhere('id', $client->client_status_id);
                $statusId = $old ? $created[$old->name ?: $old->label] : reset($created);
                DB::table('clients')->where('id', $client->id)->update(['client_status_id' => $statusId]);
            }
        }

        DB::table('payments')->orderBy('id')->each(function ($payment) {
            $userId = DB::table('clients')->where('id', $payment->client_id)->value('user_id');
            DB::table('payments')->where('id', $payment->id)->update([
                'user_id' => $userId,
                'status' => $payment->paid ? PaymentStatus::Paid->value : PaymentStatus::Due->value,
                'paid_at' => $payment->paid ? ($payment->updated_at ?: now()) : null,
            ]);
        });
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropColumn(['user_id', 'status', 'paid_at', 'notes']);
        });
        Schema::table('expenses', function (Blueprint $table) {
            $table->dropColumn(['status', 'paid_at']);
        });
        Schema::table('jobs_main', function (Blueprint $table) {
            $table->dropColumn(['status', 'completed_at']);
        });
        Schema::table('client_statuses', function (Blueprint $table) {
            $table->dropSoftDeletes();
            $table->dropColumn(['user_id', 'name', 'sort_order']);
        });
    }
};
