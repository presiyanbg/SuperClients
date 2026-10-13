<?php

namespace Tests\Unit;

use App\Models\Task;
use App\Support\RecurrenceExpander;
use Carbon\CarbonImmutable;
use InvalidArgumentException;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class RecurrenceExpanderTest extends TestCase
{
    #[DataProvider('rules')]
    public function test_it_expands_calendar_rules(array $attributes, string $from, string $to, array $expected): void
    {
        $task = new Task([
            'scheduled_date' => $attributes['start'],
            'recurrence_frequency' => $attributes['frequency'],
            'recurrence_interval' => $attributes['interval'] ?? 1,
            'recurrence_weekdays' => $attributes['weekdays'] ?? null,
            'recurrence_ends_on' => $attributes['ends'] ?? null,
            'recurrence_count' => $attributes['count'] ?? null,
        ]);

        $actual = (new RecurrenceExpander)->expand(
            $task,
            CarbonImmutable::parse($from),
            CarbonImmutable::parse($to),
        );

        $this->assertSame($expected, collect($actual)->map->toDateString()->all());
    }

    public static function rules(): array
    {
        return [
            'daily interval and count' => [
                ['start' => '2026-03-28', 'frequency' => 'daily', 'interval' => 2, 'count' => 3],
                '2026-03-28', '2026-04-10', ['2026-03-28', '2026-03-30', '2026-04-01'],
            ],
            'weekdays crossing DST' => [
                ['start' => '2026-03-27', 'frequency' => 'weekly', 'weekdays' => [1, 2, 3, 4, 5]],
                '2026-03-27', '2026-04-02', ['2026-03-27', '2026-03-30', '2026-03-31', '2026-04-01', '2026-04-02'],
            ],
            'monthly end of month' => [
                ['start' => '2024-01-31', 'frequency' => 'monthly', 'ends' => '2024-04-30'],
                '2024-01-01', '2024-04-30', ['2024-01-31', '2024-02-29', '2024-03-31', '2024-04-30'],
            ],
            'weekly selected days' => [
                ['start' => '2026-10-13', 'frequency' => 'weekly', 'interval' => 2, 'weekdays' => [2, 4]],
                '2026-10-01', '2026-11-10', ['2026-10-13', '2026-10-15', '2026-10-27', '2026-10-29', '2026-11-10'],
            ],
            'never ending series stays bounded by requested range' => [
                ['start' => '2026-01-01', 'frequency' => 'daily'],
                '2026-04-10', '2026-04-12', ['2026-04-10', '2026-04-11', '2026-04-12'],
            ],
            'end date is inclusive' => [
                ['start' => '2026-05-01', 'frequency' => 'daily', 'ends' => '2026-05-03'],
                '2026-05-01', '2026-05-10', ['2026-05-01', '2026-05-02', '2026-05-03'],
            ],
        ];
    }

    public function test_exactly_366_calendar_days_are_allowed(): void
    {
        $dates = (new RecurrenceExpander)->expand(
            new Task(['scheduled_date' => '2024-01-01', 'recurrence_frequency' => 'daily']),
            CarbonImmutable::parse('2024-01-01'),
            CarbonImmutable::parse('2024-12-31'),
        );

        $this->assertCount(366, $dates);
    }

    public function test_yearly_leap_day_uses_the_last_valid_february_day(): void
    {
        $task = new Task(['scheduled_date' => '2024-02-29', 'recurrence_frequency' => 'yearly']);
        $expander = new RecurrenceExpander;

        foreach (['2024-02-29', '2025-02-28', '2026-02-28', '2027-02-28'] as $date) {
            $this->assertSame(
                [$date],
                collect($expander->expand($task, CarbonImmutable::parse($date), CarbonImmutable::parse($date)))
                    ->map->toDateString()->all(),
            );
        }
    }

    public function test_it_rejects_ranges_larger_than_one_year(): void
    {
        $this->expectException(InvalidArgumentException::class);
        (new RecurrenceExpander)->expand(
            new Task(['scheduled_date' => '2026-01-01', 'recurrence_frequency' => 'daily']),
            CarbonImmutable::parse('2026-01-01'),
            CarbonImmutable::parse('2027-01-02'),
        );
    }
}
