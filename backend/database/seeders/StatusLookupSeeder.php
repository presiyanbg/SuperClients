<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class StatusLookupSeeder extends Seeder
{
    public function run(): void
    {
        $now = now();

        $clientStatuses = [
            ['id' => Str::uuid()->toString(), 'key' => 'active', 'label' => 'Active'],
            ['id' => Str::uuid()->toString(), 'key' => 'archived', 'label' => 'Archived'],
        ];

        $workStatuses = [
            ['id' => Str::uuid()->toString(), 'key' => 'open', 'label' => 'Open'],
            ['id' => Str::uuid()->toString(), 'key' => 'complete', 'label' => 'Complete'],
        ];

        $expenseStatuses = [
            ['id' => Str::uuid()->toString(), 'key' => 'pending', 'label' => 'Pending'],
            ['id' => Str::uuid()->toString(), 'key' => 'reimbursed', 'label' => 'Reimbursed'],
        ];

        foreach ($clientStatuses as $row) {
            DB::table('client_statuses')->updateOrInsert(
                ['key' => $row['key']],
                array_merge($row, ['created_at' => $now, 'updated_at' => $now])
            );
        }
        foreach ($workStatuses as $row) {
            DB::table('job_work_statuses')->updateOrInsert(
                ['key' => $row['key']],
                array_merge($row, ['created_at' => $now, 'updated_at' => $now])
            );
        }
        foreach ($expenseStatuses as $row) {
            DB::table('expense_statuses')->updateOrInsert(
                ['key' => $row['key']],
                array_merge($row, ['created_at' => $now, 'updated_at' => $now])
            );
        }
    }
}
