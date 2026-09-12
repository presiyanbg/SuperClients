<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class StatusLookupSeeder extends Seeder
{
    public function run(): void
    {
        // Client statuses are created per user by AppServiceProvider. Task, payment,
        // and expense statuses are PHP enums and intentionally have no lookup rows.
    }
}
