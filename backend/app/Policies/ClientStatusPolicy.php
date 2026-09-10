<?php

namespace App\Policies;

use App\Models\ClientStatus;
use App\Models\User;

class ClientStatusPolicy
{
    public function view(User $user, ClientStatus $status): bool { return $status->user_id === $user->id; }
    public function update(User $user, ClientStatus $status): bool { return $status->user_id === $user->id; }
    public function delete(User $user, ClientStatus $status): bool { return $status->user_id === $user->id; }
}
