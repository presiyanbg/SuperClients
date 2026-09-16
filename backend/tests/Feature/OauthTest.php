<?php

namespace Tests\Feature;

use App\Models\OauthProvider;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\User as SocialiteUser;
use Tests\TestCase;

class OauthTest extends TestCase
{
    use RefreshDatabase;

    public function test_each_provider_creates_a_user_and_issues_a_sanctum_token(): void
    {
        foreach (['google', 'apple', 'yahoo'] as $provider) {
            $state = 'state-'.$provider;
            Cache::put('oauth-state:'.$state, ['intent' => 'login'], now()->addMinutes(10));
            $this->fakeProvider($provider, $provider.'-id', $provider.'@example.test');

            $request = $provider === 'apple'
                ? $this->post('/api/auth/apple/callback', ['state' => $state])
                : $this->get('/api/auth/'.$provider.'/callback?state='.$state);

            $request->assertRedirect();
            $this->assertStringContainsString('/oauth/callback#token=', $request->headers->get('Location'));
            $this->assertDatabaseHas('users', ['email' => $provider.'@example.test', 'password_login_enabled' => false]);
            $this->assertDatabaseHas('oauth_providers', ['provider' => $provider, 'provider_user_id' => $provider.'-id']);
        }

        $this->assertDatabaseCount('personal_access_tokens', 3);
    }

    public function test_existing_email_is_linked_instead_of_creating_a_duplicate_user(): void
    {
        $user = User::factory()->create(['email' => 'existing@example.test']);
        Cache::put('oauth-state:link-existing', ['intent' => 'login'], now()->addMinutes(10));
        $this->fakeProvider('google', 'google-existing', 'existing@example.test');

        $this->get('/api/auth/google/callback?state=link-existing')->assertRedirect();

        $this->assertDatabaseCount('users', 1);
        $this->assertDatabaseHas('oauth_providers', [
            'user_id' => $user->id,
            'provider' => 'google',
            'provider_user_id' => 'google-existing',
        ]);
    }

    public function test_unlinked_provider_identity_can_be_linked_again_and_provider_only_user_cannot_remove_last_method(): void
    {
        $user = User::factory()->create(['password_login_enabled' => true]);
        $identity = OauthProvider::create([
            'id' => (string) str()->uuid(),
            'user_id' => $user->id,
            'provider' => 'google',
            'provider_id' => 'google-id',
            'provider_user_id' => 'google-id',
        ]);
        $this->actingAs($user, 'sanctum')->deleteJson('/api/v1/oauth-providers/'.$identity->id)
            ->assertNoContent();

        Cache::put('oauth-state:relink', ['intent' => 'login'], now()->addMinutes(10));
        $this->fakeProvider('google', 'google-id', $user->email);
        $this->get('/api/auth/google/callback?state=relink')->assertRedirect();

        $this->assertDatabaseHas('oauth_providers', ['id' => $identity->id, 'deleted_at' => null]);
        $user->update(['password_login_enabled' => false]);
        $this->actingAs($user, 'sanctum')->deleteJson('/api/v1/oauth-providers/'.$identity->id)
            ->assertUnprocessable();
    }

    public function test_inactive_account_cannot_complete_an_oauth_login(): void
    {
        $user = User::factory()->create(['email' => 'inactive@example.test', 'is_active' => false]);
        OauthProvider::create([
            'id' => (string) str()->uuid(),
            'user_id' => $user->id,
            'provider' => 'google',
            'provider_id' => 'inactive-google-id',
            'provider_user_id' => 'inactive-google-id',
        ]);
        Cache::put('oauth-state:inactive', ['intent' => 'login'], now()->addMinutes(10));
        $this->fakeProvider('google', 'inactive-google-id', $user->email);

        $this->get('/api/auth/google/callback?state=inactive')
            ->assertRedirectContains('/oauth/callback#error=account_inactive');

        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    private function fakeProvider(string $provider, string $id, string $email): void
    {
        $driver = \Mockery::mock();
        $driver->shouldReceive('stateless')->andReturnSelf();
        if ($provider === 'apple') {
            $driver->shouldReceive('cookieNonce')->andReturnSelf();
        }
        $driver->shouldReceive('user')->andReturn(SocialiteUser::fake([
            'id' => $id,
            'email' => $email,
            'name' => 'OAuth User',
        ]));
        Socialite::shouldReceive('driver')->with($provider)->andReturn($driver);
    }
}
