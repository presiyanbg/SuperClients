<?php

use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('user.{id}', function ($user, $id) {
    return (int) $user->id === (int) $id;
});

Broadcast::channel('admins', fn ($user) => $user->is_admin);

Broadcast::channel('report.{report}', function ($user, $report) {
    return \App\Models\Report::find($report)?->isVisibleTo($user) ?? false;
});
