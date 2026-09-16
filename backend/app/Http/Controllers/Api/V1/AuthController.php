<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password as PasswordBroker;
use Illuminate\Validation\Rules\Password;
use Laravel\Sanctum\Sanctum;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::defaults()],
        ]);

        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => $data['password'],
        ]);

        $token = $user->createToken('api-token')->plainTextToken;

        return response()->json(['token' => $token, 'user' => (new UserResource($user))->resolve()], 201);
    }

    public function login(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required'],
        ]);

        $user = User::where('email', $data['email'])->first();
        if (! $user || $user->is_active === false || $user->password_login_enabled === false || ! Hash::check($data['password'], $user->password)) {
            return response()->json(['message' => 'Invalid credentials'], 401);
        }

        $token = $user->createToken('api-token')->plainTextToken;

        return response()->json(['token' => $token, 'user' => (new UserResource($user))->resolve()]);
    }

    public function logout(Request $request)
    {
        if ($token = Sanctum::$personalAccessTokenModel::findToken($request->bearerToken())) {
            $token->delete();
        }

        return response()->noContent();
    }

    public function resetPassword(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'token' => ['required', 'string'],
            'password' => ['required', 'confirmed', Password::defaults()],
        ]);
        $status = PasswordBroker::reset($data, function (User $user, string $password): void {
            $user->forceFill(['password' => $password, 'password_login_enabled' => true])->save();
            $user->tokens()->delete();
        });

        abort_unless($status === PasswordBroker::PASSWORD_RESET, 422, __($status));

        return response()->json(['message' => __($status)]);
    }

    public function requestPasswordReset(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
        ]);

        PasswordBroker::sendResetLink($data);

        return response()->json([
            'message' => 'If an account exists for that email address, we sent a password reset link.',
        ], 202);
    }

    public function user(Request $request)
    {
        return response()->json((new UserResource($request->user()))->resolve());
    }

    public function update(Request $request)
    {
        $user = $request->user();
        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'calendar_start_time' => ['sometimes', 'required', 'date_format:H:i'],
            'calendar_end_time' => ['sometimes', 'required', 'date_format:H:i', 'after:calendar_start_time'],
            'max_daily_work_hours' => ['sometimes', 'required', 'numeric', 'min:0.5', 'max:24', 'multiple_of:0.5'],
            'theme' => ['sometimes', 'required', 'in:pink,blue,brown,black,white,green,purple,orange,teal,yellow,default,high-contrast,large-text'],
            'payment_nudges_enabled' => ['sometimes', 'boolean'],
            'weekly_digest_enabled' => ['sometimes', 'boolean'],
            'current_password' => ['nullable', 'string'],
            'new_password' => ['sometimes', 'required', 'confirmed', Password::defaults()],
        ]);

        if (array_key_exists('new_password', $data)) {
            if ($user->password_login_enabled !== false && ! Hash::check($data['current_password'] ?? '', $user->password)) {
                return response()->json(['message' => 'Your current password is incorrect.'], 422);
            }

            $user->forceFill([
                'password' => $data['new_password'],
                'password_login_enabled' => true,
            ])->save();
        }

        $user->update(collect($data)->only([
            'name',
            'calendar_start_time',
            'calendar_end_time',
            'max_daily_work_hours',
            'theme',
            'payment_nudges_enabled',
            'weekly_digest_enabled',
        ])->all());

        return response()->json((new UserResource($user))->resolve());
    }

    public function completeOnboarding(Request $request)
    {
        $request->user()->forceFill([
            'onboarding_completed_at' => now(),
        ])->save();

        return response()->noContent();
    }
}
