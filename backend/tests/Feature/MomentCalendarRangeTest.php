<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class MomentCalendarRangeTest extends TestCase
{
    use RefreshDatabase;

    public function test_moment_range_rejects_missing_invalid_and_inverted_dates(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->getJson('/api/v1/moments?from=2026-09-16')
            ->assertUnprocessable()
            ->assertJsonValidationErrors('to');

        $this->getJson('/api/v1/moments?from=2026-09-16&to=2026-09-15')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['from', 'to']);
    }
}
