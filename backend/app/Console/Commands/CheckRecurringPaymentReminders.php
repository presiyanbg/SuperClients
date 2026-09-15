<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Services\RecurringPaymentReminderService;
use Illuminate\Console\Command;

class CheckRecurringPaymentReminders extends Command
{
    protected $signature = 'payments:check-recurring-reminders';
    protected $description = 'Checks recurring payment cycles that are due soon and still unlogged.';

    public function handle(RecurringPaymentReminderService $reminders): int
    {
        $count = 0;
        User::query()->each(function (User $user) use ($reminders, &$count) {
            $count += $reminders->dueForUser($user)->count();
        });
        $this->info("{$count} recurring payment reminder(s) due.");

        return self::SUCCESS;
    }
}
