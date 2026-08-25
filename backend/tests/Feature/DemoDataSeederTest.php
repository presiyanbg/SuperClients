<?php

namespace Tests\Feature;

use Database\Seeders\DemoDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DemoDataSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_demo_seeder_creates_demo_user_and_client(): void
    {
        $this->seed(DemoDataSeeder::class);

        $this->assertDatabaseHas('users', [
            'email' => 'demo@example.com',
            'name' => 'Demo User',
        ]);

        $this->assertDatabaseHas('clients', [
            'name' => 'Acme Corp',
            'email' => 'hello@acme.test',
        ]);
    }
}
