<?php

namespace Tests\Feature;

use App\Models\User;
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
            'theme' => 'blue',
        ])->assertOk()
            ->assertJsonPath('name', 'Updated User')
            ->assertJsonPath('theme', 'blue');

        $this->assertDatabaseHas('users', [
            'email' => 'auth@example.test',
            'theme' => 'blue',
        ]);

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

    public function test_authenticated_user_can_complete_onboarding(): void
    {
        $user = User::factory()->create(['onboarding_completed_at' => null]);
        $token = $user->createToken('test')->plainTextToken;

        $this->withToken($token)->postJson('/api/v1/user/onboarding/complete')
            ->assertNoContent();

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
        ]);
        $this->assertNotNull($user->fresh()->onboarding_completed_at);
        $this->withToken($token)->getJson('/api/v1/user')
            ->assertOk()
            ->assertJsonPath('onboardingCompletedAt', fn ($value) => is_string($value));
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

    public function test_client_error_traffic_does_not_lock_the_login_endpoint(): void
    {
        $user = User::factory()->create([
            'email' => 'rate-limit@example.test',
            'password' => 'password-123',
        ]);

        for ($attempt = 0; $attempt < 6; $attempt++) {
            $this->postJson('/api/v1/client-errors', [
                'source' => 'api',
                'message' => 'Expired request '.$attempt,
                'status' => 401,
            ])->assertNoContent();
        }

        $this->postJson('/api/v1/login', [
            'email' => $user->email,
            'password' => 'password-123',
        ])->assertOk();
    }

    public function test_user_can_change_password_after_confirming_the_current_password(): void
    {
        $user = User::factory()->create([
            'email' => 'password-change@example.test',
            'password' => 'old-password',
        ]);
        $token = $user->createToken('test')->plainTextToken;

        $this->withToken($token)->putJson('/api/v1/user', [
            'current_password' => 'incorrect-password',
            'new_password' => 'new-password',
            'new_password_confirmation' => 'new-password',
        ])->assertUnprocessable();

        $this->withToken($token)->putJson('/api/v1/user', [
            'current_password' => 'old-password',
            'new_password' => 'new-password',
            'new_password_confirmation' => 'new-password',
        ])->assertOk()->assertJsonPath('passwordLoginEnabled', true);

        $this->postJson('/api/v1/login', [
            'email' => $user->email,
            'password' => 'old-password',
        ])->assertUnauthorized();
        $this->postJson('/api/v1/login', [
            'email' => $user->email,
            'password' => 'new-password',
        ])->assertOk();
    }
}
