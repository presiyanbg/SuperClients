<?php

namespace Database\Seeders;

use App\Models\Client;
use App\Models\Expense;
use App\Models\Job;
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

        // pick first status ids if present
        $clientStatusId = DB::table('client_statuses')->value('id');
        $paymentStatusId = DB::table('job_payment_statuses')->value('id');
        $workStatusId = DB::table('job_work_statuses')->value('id');
        $expenseStatusId = DB::table('expense_statuses')->value('id');

        $clientId = Str::uuid()->toString();
        Client::create([
            'id' => $clientId,
            'user_id' => $userId,
            'client_status_id' => $clientStatusId,
            'name' => 'Acme Corp',
            'email' => 'hello@acme.test',
            'phone' => '555-0100',
            'notes' => 'Demo client',
        ]);

        $jobId = Str::uuid()->toString();
        Job::create([
            'id' => $jobId,
            'client_id' => $clientId,
            'number' => 1,
            'title' => 'Website Design',
            'info' => 'Landing page redesign',
            'payment_status_id' => $paymentStatusId,
            'work_status_id' => $workStatusId,
            'revenue' => 1200.00,
            'expenses' => 50.00,
            'date' => now()->addDays(3)->toDateString(),
            'hour' => 10,
            'duration' => 120,
        ]);

        Expense::create([
            'id' => Str::uuid()->toString(),
            'user_id' => $userId,
            'job_id' => $jobId,
            'label' => 'Stock photos',
            'amount' => 50.00,
            'date' => now()->toDateString(),
            'category' => 'materials',
            'expense_status_id' => $expenseStatusId,
            'billable' => true,
        ]);
    }
}
