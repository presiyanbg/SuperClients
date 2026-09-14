<?php

namespace App\Http\Controllers\Api\Admin;

use App\Events\ReportUpdated;
use App\Http\Controllers\Controller;
use App\Http\Resources\StatisticsResource;
use App\Http\Resources\ReportResource;
use App\Http\Resources\UserResource;
use App\Models\Payment;
use App\Models\ClientError;
use App\Models\Report;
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

    public function reports(Request $request)
    {
        $data = $request->validate([
            'status' => ['nullable', 'in:open,in_progress,resolved,answered'],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date'],
            'sort' => ['nullable', 'in:newest,oldest'],
        ]);

        $reports = Report::with(['user', 'messages' => fn ($query) => $query->with('sender')->orderBy('created_at')])
            ->when($data['status'] ?? null, fn ($query, $status) => $query->where('status', $status))
            ->when($data['from'] ?? null, fn ($query, $from) => $query->whereDate('created_at', '>=', $from))
            ->when($data['to'] ?? null, fn ($query, $to) => $query->whereDate('created_at', '<=', $to))
            ->orderBy('created_at', ($data['sort'] ?? 'newest') === 'oldest' ? 'asc' : 'desc')->get();

        return ReportResource::collection($reports);
    }

    public function updateReport(Request $request, Report $report): ReportResource
    {
        $data = $request->validate([
            'status' => ['nullable', 'in:open,in_progress,resolved,answered'],
            'message' => ['nullable', 'string', 'max:10000'],
        ]);

        if (! empty($data['message'])) {
            $report->messages()->create(['sender_id' => $request->user()->id, 'message' => $data['message']]);
            $data['status'] = 'answered';
        }

        if (isset($data['status'])) {
            $report->update(['status' => $data['status']]);
        }

        $report = $report->fresh()->load(['user', 'messages.sender']);
        ReportUpdated::dispatch($report);

        return new ReportResource($report);
    }

    public function reportNotifications()
    {
        $reports = Report::with(['user', 'messages' => fn ($query) => $query->with('sender')->orderBy('created_at')])
            ->latest()
            ->get();

        return ReportResource::collection($reports);
    }

    public function markReportNotificationsRead(Report $report)
    {
        $report->update(['admin_read_at' => now()]);
        $report->messages()
            ->whereHas('sender', fn ($sender) => $sender->where('is_admin', false))
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        return response()->noContent();
    }

    public function clientErrors(Request $request)
    {
        $data = $request->validate(['per_page' => ['nullable', 'integer', 'between:1,100']]);

        return \App\Http\Resources\ClientErrorResource::collection(
            ClientError::with('user')->latest()->paginate($data['per_page'] ?? 50)->withQueryString(),
        );
    }
}
