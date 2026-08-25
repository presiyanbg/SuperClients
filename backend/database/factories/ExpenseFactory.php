<?php

namespace Database\Factories;

use App\Models\Expense;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

class ExpenseFactory extends Factory
{
    protected $model = Expense::class;

    public function definition(): array
    {
        return [
            'id' => Str::uuid()->toString(),
            'user_id' => null,
            'job_id' => null,
            'label' => $this->faker->word,
            'amount' => $this->faker->randomFloat(2, 1, 500),
            'date' => now()->toDateString(),
            'category' => 'other',
            'expense_status_id' => null,
            'billable' => true,
            'markup' => null,
            'rebill_paid' => false,
        ];
    }
}
