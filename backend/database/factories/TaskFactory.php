<?php

namespace Database\Factories;

use App\Models\Task;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

class TaskFactory extends Factory
{
    protected $model = Task::class;

    public function definition(): array
    {
        return [
            'id' => Str::uuid()->toString(),
            'client_id' => null,
            'number' => $this->faker->numberBetween(1, 100),
            'title' => $this->faker->sentence(3),
            'info' => $this->faker->paragraph,
            'work_status_id' => null,
            'scheduled_date' => now()->toDateString(),
            'hour' => $this->faker->numberBetween(8, 17),
            'duration' => $this->faker->numberBetween(30, 240),
        ];
    }
}
