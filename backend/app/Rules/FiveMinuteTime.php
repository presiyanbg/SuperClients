<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class FiveMinuteTime implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_numeric($value)) {
            $fail('The :attribute field must be a number.');

            return;
        }

        $minutes = (float) $value * 60;
        $roundedMinutes = round($minutes);
        if (
            $roundedMinutes < 0
            || $roundedMinutes >= 24 * 60
            || abs($minutes - $roundedMinutes) > 0.01
            || ((int) $roundedMinutes) % 5 !== 0
        ) {
            $fail('The :attribute field must be a valid time using 5-minute increments.');
        }
    }
}
