<?php

namespace App\Policies;

use App\Models\JobPriority;
use App\Models\User;

class JobPriorityPolicy
{
    public function view(User $user, JobPriority $priority): bool { return $priority->user_id === $user->id; }
    public function update(User $user, JobPriority $priority): bool { return $priority->user_id === $user->id; }
    public function delete(User $user, JobPriority $priority): bool { return $priority->user_id === $user->id; }
}
