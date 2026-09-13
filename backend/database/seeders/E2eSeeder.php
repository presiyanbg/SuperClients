<?php

namespace Database\Seeders;

use App\Models\Client;
use App\Models\ClientStatus;
use App\Models\Expense;
use App\Models\Task;
use App\Models\Moment;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/** Deterministic, disposable data for browser tests only. */
class E2eSeeder extends Seeder
{
    public function run(): void
    {
        $owner = User::create([
            'name' => 'E2E Owner',
            'email' => 'e2e.owner@stickly.test',
            'password' => Hash::make('E2ePassword!123'),
            'is_admin' => true,
        ]);
        $other = User::create([
            'name' => 'E2E Other',
            'email' => 'e2e.other@stickly.test',
            'password' => Hash::make('E2ePassword!123'),
        ]);

        $ownerStatus = ClientStatus::withoutGlobalScopes()
            ->where('user_id', $owner->id)->where('name', 'Active')->value('id');
        $otherStatus = ClientStatus::withoutGlobalScopes()
            ->where('user_id', $other->id)->where('name', 'Lead')->value('id');
        $priority = \App\Models\TaskPriority::withoutGlobalScopes()
            ->where('user_id', $owner->id)->where('name', 'High')->value('id');

        $client = Client::withoutGlobalScopes()->create([
            'id' => '10000000-0000-4000-8000-000000000001',
            'user_id' => $owner->id,
            'client_status_id' => $ownerStatus,
            'name' => 'Seeded Client',
            'email' => 'seeded.client@example.test',
            'phone' => '+1 555 0100',
            'about' => 'Seeded client details',
        ]);
        $otherClient = Client::withoutGlobalScopes()->create([
            'id' => '20000000-0000-4000-8000-000000000001',
            'user_id' => $other->id,
            'client_status_id' => $otherStatus,
            'name' => 'Other Tenant Client',
            'email' => 'other.client@example.test',
        ]);
        $today = now()->startOfWeek()->toDateString();
        $year = now()->year;
        $task = Task::withoutGlobalScopes()->create([
            'id' => '10000000-0000-4000-8000-000000000002',
            'client_id' => $client->id,
            'task_priority_id' => $priority,
            'number' => 101,
            'title' => 'Seeded Calendar Task',
            'info' => 'A deterministic scheduled task',
            'status' => 'in_progress',
            'scheduled_date' => $today,
            'due_date' => $today,
            'hour' => 10,
            'duration' => 3,
        ]);
        Task::withoutGlobalScopes()->create([
            'id' => '10000000-0000-4000-8000-000000000007',
            'client_id' => $client->id,
            'task_priority_id' => $priority,
            'number' => 103,
            'title' => 'Seeded Adjacent Task',
            'info' => 'A task directly after the seeded calendar task',
            'status' => 'not_started',
            'scheduled_date' => $today,
            'due_date' => $today,
            'hour' => 13,
            'duration' => 1,
        ]);
        Task::withoutGlobalScopes()->create([
            'id' => '20000000-0000-4000-8000-000000000002',
            'client_id' => $otherClient->id,
            'number' => 201,
            'title' => 'Other Tenant Task',
            'status' => 'not_started',
            'scheduled_date' => $today,
            'due_date' => $today,
        ]);
        Task::withoutGlobalScopes()->create([
            'id' => '10000000-0000-4000-8000-000000000006',
            'client_id' => $client->id,
            'task_priority_id' => $priority,
            'number' => 102,
            'title' => 'Seeded Unassigned Task',
            'status' => 'not_started',
            'scheduled_date' => $today,
            'due_date' => $today,
            'duration' => 1,
        ]);
        Payment::withoutGlobalScopes()->create([
            'id' => '10000000-0000-4000-8000-000000000003',
            'user_id' => $owner->id,
            'client_id' => $client->id,
            'task_id' => $task->id,
            'label' => 'Seeded Payment',
            'amount' => 150,
            'date' => "$year-06-15",
            'status' => 'paid',
        ]);
        Expense::withoutGlobalScopes()->create([
            'id' => '10000000-0000-4000-8000-000000000004',
            'user_id' => $owner->id,
            'client_id' => $client->id,
            'task_id' => $task->id,
            'label' => 'Seeded Expense',
            'amount' => 40,
            'date' => "$year-06-16",
            'category' => 'materials',
            'status' => 'due',
        ]);
        Moment::withoutGlobalScopes()->create([
            'id' => '10000000-0000-4000-8000-000000000005',
            'user_id' => $owner->id,
            'title' => 'Seeded Medication',
            'info' => 'Take medication',
            'scheduled_date' => $today,
            'hour' => 11,
            'duration' => 1,
        ]);
    }
}
