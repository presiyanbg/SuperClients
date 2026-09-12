<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;

class SeedAdminUser extends Command
{
    protected $signature = 'admin:seed';
    protected $description = 'Create or promote the configured initial administrator';

    public function handle(): int
    {
        $email = trim((string) env('ADMIN_EMAIL'));
        $password = (string) env('ADMIN_PASSWORD');
        if ($email === '' || $password === '') {
            $this->warn('ADMIN_EMAIL and ADMIN_PASSWORD are not set; no admin user was seeded.');

            return self::SUCCESS;
        }

        $user = User::firstOrNew(['email' => $email]);
        $user->name = $user->exists ? $user->name : (env('ADMIN_NAME') ?: 'Administrator');
        $user->is_admin = true;
        $user->is_active = true;
        $user->subscription_status ??= 'active';
        if (! $user->exists || ! Hash::check($password, (string) $user->password)) {
            $user->password = $password;
        }
        $user->save();

        $this->info("Administrator {$user->email} is ready.");

        return self::SUCCESS;
    }
}
