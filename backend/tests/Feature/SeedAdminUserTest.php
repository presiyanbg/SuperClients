<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SeedAdminUserTest extends TestCase
{
    use RefreshDatabase;

    public function test_existing_admin_password_is_not_replaced_during_startup_seed(): void
    {
        $user = User::factory()->create([
            'email' => 'admin-seed@example.test',
            'password' => 'user-chosen-password',
            'is_admin' => false,
        ]);
        $previousEmail = getenv('ADMIN_EMAIL');
        $previousPassword = getenv('ADMIN_PASSWORD');

        try {
            $this->setEnvironmentVariable('ADMIN_EMAIL', $user->email);
            $this->setEnvironmentVariable('ADMIN_PASSWORD', 'configured-startup-password');

            $this->artisan('admin:seed')->assertSuccessful();
        } finally {
            $this->setEnvironmentVariable('ADMIN_EMAIL', $previousEmail === false ? null : $previousEmail);
            $this->setEnvironmentVariable('ADMIN_PASSWORD', $previousPassword === false ? null : $previousPassword);
        }

        $user->refresh();
        $this->assertTrue($user->is_admin);
        $this->assertTrue(Hash::check('user-chosen-password', $user->password));
    }

    private function setEnvironmentVariable(string $key, ?string $value): void
    {
        if ($value === null) {
            putenv($key);
            unset($_ENV[$key], $_SERVER[$key]);

            return;
        }

        putenv("{$key}={$value}");
        $_ENV[$key] = $value;
        $_SERVER[$key] = $value;
    }
}
