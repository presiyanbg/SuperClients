<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class TaskDuration implements ValidationRule
{
    public function __construct(
        private readonly float $maximumHours,
        private readonly int $minimumMinutes = 5,
    ) {}

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_numeric($value)) {
            $fail('The :attribute field must be a number.');

            return;
        }

        $minutes = (float) $value * 60;
        $roundedMinutes = round($minutes);

        if ($roundedMinutes < $this->minimumMinutes) {
            $fail("The :attribute field must be at least {$this->minimumMinutes} minutes.");

            return;
        }

        if (abs($minutes - $roundedMinutes) > 0.01 || ((int) $roundedMinutes) % 5 !== 0) {
            $fail('The :attribute field must use 5-minute increments.');

            return;
        }

        if ($roundedMinutes > round($this->maximumHours * 60)) {
            $fail('The :attribute field cannot exceed your daily work-hours setting.');
        }
    }
}
