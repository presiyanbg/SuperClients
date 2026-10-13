<?php

namespace App\Services;

use App\Models\Client;
use App\Models\Expense;
use App\Models\Payment;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

class UserStatisticsService
{
    public function __construct(private readonly TaskOccurrenceService $occurrences)
    {
    }

    public function forUser(User $user, int $year): array
    {
        $from = sprintf('%d-01-01', $year);
        $until = sprintf('%d-01-01', $year + 1);

        $clients = Client::withoutGlobalScope('owned')->where('user_id', $user->id);
        $totalClients = (clone $clients)->whereBetween('created_at', [$from, $until])->count();
        $totalTasks = $this->occurrences->between(
            CarbonImmutable::parse($from),
            CarbonImmutable::parse($until)->subDay(),
            false,
            $user,
        )->count();
        $payments = Payment::withoutGlobalScope('owned')->where('user_id', $user->id)->where('date', '>=', $from)->where('date', '<', $until);
        $expenses = Expense::withoutGlobalScope('owned')->where('user_id', $user->id)->where('date', '>=', $from)->where('date', '<', $until);
        $totalPayments = (float) (clone $payments)->sum('amount');
        $totalExpenses = (float) (clone $expenses)->sum('amount');

        $monthExpression = match (DB::connection()->getDriverName()) {
            'pgsql' => 'EXTRACT(MONTH FROM date)::integer',
            'mysql', 'mariadb' => 'MONTH(date)',
            default => "CAST(strftime('%m', date) AS INTEGER)",
        };
        $monthlyRows = DB::query()->fromSub(
            (clone $payments)->selectRaw("$monthExpression as month, amount as payments, 0 as expenses")
                ->unionAll((clone $expenses)->selectRaw("$monthExpression as month, 0 as payments, amount as expenses")),
            'financial_rows'
        )->selectRaw('month, COALESCE(SUM(payments), 0) as payments, COALESCE(SUM(expenses), 0) as expenses')
            ->groupBy('month')->orderBy('month')->get()->keyBy('month');

        return [
            'year' => $year,
            'total_clients' => $totalClients,
            'total_tasks' => $totalTasks,
            'total_payments' => $totalPayments,
            'total_revenue' => $totalPayments - $totalExpenses,
            'total_expenses' => $totalExpenses,
            'monthly_breakdown' => collect(range(1, 12))->map(function (int $month) use ($monthlyRows): array {
                $row = $monthlyRows->get($month);
                $payments = (float) ($row->payments ?? 0);
                $expenses = (float) ($row->expenses ?? 0);

                return ['month' => $month, 'payments' => $payments, 'revenue' => $payments - $expenses, 'expenses' => $expenses];
            })->all(),
        ];
    }
}
