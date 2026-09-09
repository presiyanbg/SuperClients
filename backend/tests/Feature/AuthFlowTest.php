<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_register_login_user_update_and_logout_use_sanctum_tokens(): void
    {
        $register = $this->postJson('/api/v1/register', [
            'name' => 'Test User',
            'email' => 'auth@example.test',
            'password' => 'password-123',
            'password_confirmation' => 'password-123',
        ]);

        $register->assertCreated()->assertJsonStructure(['token', 'user' => ['id', 'name', 'email']]);
        $registerToken = $register->json('token');

        $this->withToken($registerToken)->getJson('/api/v1/user')
            ->assertOk()
            ->assertJsonPath('email', 'auth@example.test');

        $login = $this->postJson('/api/v1/login', [
            'email' => 'auth@example.test',
            'password' => 'password-123',
        ]);

        $login->assertOk()->assertJsonStructure(['token', 'user']);
        $loginToken = $login->json('token');
        $loginTokenId = explode('|', $loginToken, 2)[0];

        $this->withToken($loginToken)->putJson('/api/v1/user', [
            'name' => 'Updated User',
        ])->assertOk()->assertJsonPath('name', 'Updated User');

        $this->assertDatabaseHas('personal_access_tokens', ['id' => $loginTokenId]);
        $this->withToken($loginToken)->postJson('/api/v1/logout')->assertNoContent();
        $this->assertDatabaseMissing('personal_access_tokens', ['id' => $loginTokenId]);
        app('auth')->forgetGuards();
        $this->withToken($loginToken)->getJson('/api/v1/user')->assertUnauthorized();
    }

    public function test_invalid_credentials_and_protected_routes_are_rejected(): void
    {
        $this->getJson('/api/v1/user')->assertUnauthorized();

        $this->postJson('/api/v1/login', [
            'email' => 'missing@example.test',
            'password' => 'wrong-password',
        ])->assertUnauthorized();
    }

    public function test_login_attempts_are_rate_limited(): void
    {
        $credentials = [
            'email' => 'missing@example.test',
            'password' => 'wrong-password',
        ];

        for ($attempt = 0; $attempt < 6; $attempt++) {
            $this->postJson('/api/v1/login', $credentials)->assertUnauthorized();
        }

        $this->postJson('/api/v1/login', $credentials)->assertTooManyRequests();
    }
}
