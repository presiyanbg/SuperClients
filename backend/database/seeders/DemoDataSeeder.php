<?php

namespace Database\Seeders;

use App\Models\Client;
use App\Models\Expense;
use App\Models\Task;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class DemoDataSeeder extends Seeder
{
    public function run(): void
    {
        $now = now();

        $user = User::firstOrCreate(
            ['email' => 'demo@example.com'],
            ['name' => 'Demo User', 'password' => Hash::make('password')]
        );
        $userId = $user->id;

        $clientStatusId = DB::table('client_statuses')->where('user_id', $userId)->orderBy('sort_order')->value('id');

        $clientId = Str::uuid()->toString();
        Client::create([
            'id' => $clientId,
            'user_id' => $userId,
            'client_status_id' => $clientStatusId,
            'name' => 'Acme Corp',
            'email' => 'hello@acme.test',
            'phone' => '555-0100',
            'about' => 'Demo client',
        ]);

        $taskId = Str::uuid()->toString();
        Task::create([
            'id' => $taskId,
            'client_id' => $clientId,
            'number' => 1,
            'title' => 'Website Design',
            'info' => 'Landing page redesign',
            'status' => \App\Enums\TaskStatus::InProgress,
            'date' => now()->addDays(3)->toDateString(),
            'hour' => 10,
            'duration' => 120,
        ]);

        Expense::create([
            'id' => Str::uuid()->toString(),
            'user_id' => $userId,
            'client_id' => $clientId,
            'task_id' => $taskId,
            'label' => 'Stock photos',
            'amount' => 50.00,
            'date' => now()->toDateString(),
            'category' => 'materials',
            'status' => \App\Enums\PaymentStatus::Due,
        ]);
    }
}
