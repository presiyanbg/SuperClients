<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'calendarStartTime' => substr((string) $this->calendar_start_time, 0, 5),
            'calendarEndTime' => substr((string) $this->calendar_end_time, 0, 5),
            'maxDailyWorkHours' => (float) $this->max_daily_work_hours,
            'theme' => $this->theme ?? 'pink',
            'paymentNudgesEnabled' => $this->payment_nudges_enabled !== false,
            'weeklyDigestEnabled' => $this->weekly_digest_enabled === true,
            'passwordLoginEnabled' => $this->password_login_enabled !== false,
            'isAdmin' => (bool) $this->is_admin,
            'isActive' => $this->is_active !== false,
            'subscriptionStatus' => $this->subscription_status,
            'onboardingCompletedAt' => $this->onboarding_completed_at?->toISOString(),
        ];
    }
}
