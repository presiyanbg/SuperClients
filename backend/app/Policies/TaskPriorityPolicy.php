<?php

namespace App\Policies;

use App\Models\TaskPriority;
use App\Models\User;

class TaskPriorityPolicy
{
    public function view(User $user, TaskPriority $priority): bool { return $priority->user_id === $user->id; }
    public function update(User $user, TaskPriority $priority): bool { return $priority->user_id === $user->id; }
    public function delete(User $user, TaskPriority $priority): bool { return $priority->user_id === $user->id; }
}
