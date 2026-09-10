<?php

namespace App\Enums;

enum JobStatus: string
{
    case NotStarted = 'not_started';
    case InProgress = 'in_progress';
    case Done = 'done';
}
