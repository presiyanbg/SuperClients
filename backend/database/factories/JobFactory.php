<?php

namespace Database\Factories;

use App\Models\Job;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

class JobFactory extends Factory
{
    protected $model = Job::class;

    public function definition(): array
    {
        return [
            'id' => Str::uuid()->toString(),
            'client_id' => null,
            'number' => $this->faker->numberBetween(1, 100),
            'title' => $this->faker->sentence(3),
            'info' => $this->faker->paragraph,
            'payment_status_id' => null,
            'work_status_id' => null,
            'revenue' => $this->faker->randomFloat(2, 0, 2000),
            'expenses' => $this->faker->randomFloat(2, 0, 500),
            'date' => now()->toDateString(),
            'hour' => $this->faker->numberBetween(8, 17),
            'duration' => $this->faker->numberBetween(30, 240),
        ];
    }
}
