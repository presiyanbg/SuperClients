<?php

namespace App\Policies;

use App\Models\Payment;
use App\Models\User;

class PaymentPolicy
{
    public function view(User $user, Payment $payment): bool { return $payment->user_id === $user->id; }
    public function update(User $user, Payment $payment): bool { return $payment->user_id === $user->id; }
    public function delete(User $user, Payment $payment): bool { return $payment->user_id === $user->id; }
}
