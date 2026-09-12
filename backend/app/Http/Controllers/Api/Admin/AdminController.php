<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\StatisticsResource;
use App\Http\Resources\UserResource;
use App\Models\Payment;
use App\Models\User;
use App\Services\UserStatisticsService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Password;

class AdminController extends Controller
{
    public function __construct(private readonly UserStatisticsService $statistics) {}

    public function users(Request $request)
    {
        $data = $request->validate(['search' => ['nullable', 'string', 'max:255'], 'per_page' => ['nullable', 'integer', 'between:1,100']]);
        $users = User::query()->when($data['search'] ?? null, fn ($query, $search) => $query->where(fn ($q) => $q->whereRaw('LOWER(name) LIKE ?', ['%' . strtolower($search) . '%'])->orWhereRaw('LOWER(email) LIKE ?', ['%' . strtolower($search) . '%'])))
            ->orderBy('name')->paginate($data['per_page'] ?? 20)->withQueryString();

        return UserResource::collection($users);
    }

    public function statistics(Request $request, User $user): StatisticsResource
    {
        $data = $request->validate(['year' => ['nullable', 'integer', 'between:2000,2100']]);
        $year = (int) ($data['year'] ?? now()->year);

        return new StatisticsResource($this->statistics->forUser($user, $year));
    }

    public function payments(): array
    {
        return [
            'data' => [
                'total_users' => User::count(),
                'active_users' => User::where('is_active', true)->count(),
                'suspended_users' => User::where('is_active', false)->count(),
                // Client payment totals are operational data, not Stickly subscriptions.
                'client_payment_status_breakdown' => Payment::withoutGlobalScope('owned')->selectRaw('status, COUNT(*) as count, COALESCE(SUM(amount), 0) as amount')->groupBy('status')->get(),
                'subscription_status_breakdown' => User::selectRaw('subscription_status, COUNT(*) as count')->groupBy('subscription_status')->get(),
            ],
        ];
    }

    public function resetPassword(User $user)
    {
        $status = Password::sendResetLink(['email' => $user->email]);
        abort_unless($status === Password::RESET_LINK_SENT, 422, __($status));

        return response()->json(['message' => __($status)], 202);
    }

    public function suspend(Request $request, User $user): UserResource
    {
        abort_if($user->is($request->user()), 422, 'You cannot suspend your own account.');
        $user->forceFill(['is_active' => false])->save();
        $user->tokens()->delete();

        return new UserResource($user);
    }

    public function reactivate(User $user): UserResource
    {
        $user->forceFill(['is_active' => true])->save();

        return new UserResource($user);
    }
}
