<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\OauthProvider;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\User as SocialiteUser;
use Throwable;

class OauthController extends Controller
{
    private const PROVIDERS = ['google', 'apple', 'yahoo'];

    public function redirect(string $provider, Request $request): RedirectResponse
    {
        $this->ensureProvider($provider);

        $state = $request->query('state');
        if (! is_string($state) || ! Cache::has($this->stateKey($state))) {
            $state = Str::random(64);
            Cache::put($this->stateKey($state), ['intent' => 'login'], now()->addMinutes(10));
        }

        $driver = Socialite::driver($provider)->stateless()->with(['state' => $state]);
        if ($provider === 'apple') {
            $driver->cookieNonce();
        }

        return $driver->redirect();
    }

    public function callback(string $provider, Request $request): RedirectResponse
    {
        $this->ensureProvider($provider);
        $state = $request->input('state');
        $payload = is_string($state) ? Cache::pull($this->stateKey($state)) : null;
        if (! is_array($payload)) {
            return $this->frontendRedirect('error=oauth_state_expired');
        }

        try {
            $driver = Socialite::driver($provider)->stateless();
            if ($provider === 'apple') {
                $driver->cookieNonce();
            }
            /** @var SocialiteUser $socialiteUser */
            $socialiteUser = $driver->user();
        } catch (Throwable) {
            return $this->frontendRedirect('error=oauth_failed');
        }

        $providerUserId = (string) $socialiteUser->getId();
        if ($providerUserId === '') {
            return $this->frontendRedirect('error=oauth_identity_missing');
        }

        if (($payload['intent'] ?? null) === 'link') {
            $user = User::find($payload['user_id'] ?? null);
            if (! $user) {
                return $this->frontendRedirect('error=oauth_link_expired');
            }
            if ($user->is_active === false) {
                return $this->frontendRedirect('error=account_inactive');
            }
            $this->linkProvider($user, $provider, $providerUserId, $socialiteUser);

            return $this->frontendRedirect('linked='.rawurlencode($provider));
        }

        $identity = OauthProvider::query()
            ->where('provider', $provider)
            ->where('provider_user_id', $providerUserId)
            ->first();

        if ($identity) {
            $user = $identity->user;
            if (! $user || $user->is_active === false) {
                return $this->frontendRedirect('error=account_inactive');
            }
            $this->updateProvider($identity, $socialiteUser);
        } else {
            $email = $socialiteUser->getEmail();
            $user = $email ? User::where('email', $email)->first() : null;
            if ($user && $user->is_active === false) {
                return $this->frontendRedirect('error=account_inactive');
            }
            $user ??= User::create([
                'name' => $socialiteUser->getName() ?: ($email ? Str::before($email, '@') : $provider.' user'),
                'email' => $email ?: $provider.'-'.$providerUserId.'@oauth.invalid',
                'password' => Str::random(64),
                'password_login_enabled' => false,
            ]);
            $this->linkProvider($user, $provider, $providerUserId, $socialiteUser);
        }

        $token = $user->createToken('oauth-'.$provider)->plainTextToken;

        return $this->frontendRedirect('token='.rawurlencode($token));
    }

    public function link(string $provider, Request $request): array
    {
        $this->ensureProvider($provider);
        $state = Str::random(64);
        Cache::put($this->stateKey($state), [
            'intent' => 'link',
            'user_id' => $request->user()->id,
        ], now()->addMinutes(10));

        return ['redirect_url' => url('/api/auth/'.$provider.'/redirect?state='.rawurlencode($state))];
    }

    public function index(Request $request): array
    {
        return ['data' => $request->user()->oauthProviders()
            ->get(['id', 'provider', 'created_at'])
            ->map(fn (OauthProvider $identity) => [
                'id' => $identity->id,
                'provider' => $identity->provider,
                'linkedAt' => $identity->created_at?->toISOString(),
            ])];
    }

    public function destroy(OauthProvider $oauthProvider, Request $request)
    {
        abort_unless($oauthProvider->user_id === $request->user()->id, 404);
        abort_if($request->user()->password_login_enabled === false && $request->user()->oauthProviders()->count() <= 1, 422, 'Keep at least one linked sign-in method.');
        $oauthProvider->delete();

        return response()->noContent();
    }

    private function linkProvider(User $user, string $provider, string $providerUserId, SocialiteUser $socialiteUser): void
    {
        $identity = OauthProvider::withTrashed()
            ->where('provider', $provider)
            ->where('provider_user_id', $providerUserId)
            ->first();

        if ($identity && $identity->user_id !== $user->id) {
            abort(409, 'This provider account is already linked to another user.');
        }

        $identity ??= new OauthProvider(['id' => (string) Str::uuid()]);
        $identity->fill([
            'user_id' => $user->id,
            'provider' => $provider,
            // provider_id is retained for compatibility with the original schema.
            'provider_id' => $providerUserId,
            'provider_user_id' => $providerUserId,
        ]);
        if ($identity->trashed()) {
            $identity->restore();
        } else {
            $identity->save();
        }
        $this->updateProvider($identity, $socialiteUser);
    }

    private function updateProvider(OauthProvider $identity, SocialiteUser $socialiteUser): void
    {
        $identity->fill([
            'access_token' => $socialiteUser->token,
            'refresh_token' => $socialiteUser->refreshToken,
            'expires_at' => $socialiteUser->expiresIn ? now()->addSeconds($socialiteUser->expiresIn) : null,
        ])->save();
    }

    private function ensureProvider(string $provider): void
    {
        abort_unless(in_array($provider, self::PROVIDERS, true), 404);
    }

    private function stateKey(string $state): string
    {
        return 'oauth-state:'.$state;
    }

    private function frontendRedirect(string $fragment): RedirectResponse
    {
        return redirect(rtrim((string) config('app.frontend_url'), '/').'/oauth/callback#'.$fragment);
    }
}
