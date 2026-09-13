<?php

namespace Tests\Feature;

use App\Enums\PaymentStatus;
use App\Models\Client;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class AdminPanelTest extends TestCase
{
    use RefreshDatabase;

    public function test_non_admin_cannot_access_admin_routes(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('test')->plainTextToken;

        foreach ([
            ['get', '/api/admin/users'],
            ['get', '/api/admin/payments'],
            ['get', '/api/admin/users/'.$user->id.'/statistics'],
            ['get', '/api/admin/client-errors'],
            ['post', '/api/admin/users/'.$user->id.'/reset-password'],
            ['post', '/api/admin/users/'.$user->id.'/suspend'],
            ['post', '/api/admin/users/'.$user->id.'/reactivate'],
        ] as [$method, $url]) {
            $this->withToken($token)->{$method.'Json'}($url)->assertForbidden();
        }
    }

    public function test_admin_can_list_search_view_statistics_reset_and_suspend_users(): void
    {
        Notification::fake();
        $admin = User::factory()->create(['is_admin' => true]);
        $account = User::factory()->create(['name' => 'Needle Haystack', 'email' => 'needle@example.test']);
        $client = Client::factory()->create(['user_id' => $account->id]);
        Payment::create(['user_id' => $account->id, 'client_id' => $client->id, 'label' => 'Invoice', 'amount' => 125, 'date' => '2026-02-10', 'status' => PaymentStatus::Paid]);
        $token = $admin->createToken('test')->plainTextToken;

        $this->withToken($token)->getJson('/api/admin/users?search=needle')
            ->assertOk()->assertJsonPath('data.0.id', $account->id);
        $this->withToken($token)->getJson('/api/admin/users/'.$account->id.'/statistics?year=2026')
            ->assertOk()->assertJsonPath('data.total_clients', 1)->assertJsonPath('data.total_payments', 125);
        $this->withToken($token)->getJson('/api/admin/payments')
            ->assertOk()->assertJsonPath('data.total_users', 2);
        $this->withToken($token)->postJson('/api/admin/users/'.$account->id.'/reset-password')
            ->assertStatus(202);
        $this->withToken($token)->postJson('/api/admin/users/'.$account->id.'/suspend')
            ->assertOk()->assertJsonPath('data.isActive', false);
        $this->assertDatabaseHas('users', ['id' => $account->id, 'is_active' => false]);
        $this->withToken($token)->postJson('/api/admin/users/'.$account->id.'/reactivate')
            ->assertOk()->assertJsonPath('data.isActive', true);
    }

    public function test_suspended_user_cannot_log_in_or_use_existing_tokens(): void
    {
        $user = User::factory()->create(['email' => 'suspended@example.test', 'password' => 'password-123', 'is_active' => false]);
        $token = $user->createToken('test')->plainTextToken;

        $this->postJson('/api/v1/login', ['email' => $user->email, 'password' => 'password-123'])->assertUnauthorized();
        $this->withToken($token)->getJson('/api/v1/user')->assertForbidden();
    }
}
