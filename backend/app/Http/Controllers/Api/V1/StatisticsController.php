<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StatisticsRequest;
use App\Http\Resources\StatisticsResource;
use App\Models\Client;
use App\Models\Expense;
use App\Models\Task;
use App\Models\Payment;
use Illuminate\Support\Facades\DB;

class StatisticsController extends Controller
{
    public function __invoke(StatisticsRequest $request): StatisticsResource
    {
        $year = (int) $request->validated('year');
        $from = sprintf('%d-01-01', $year);
        $until = sprintf('%d-01-01', $year + 1);

        $totalClients = Client::where('created_at', '>=', $from)->where('created_at', '<', $until)->count();
        $totalTasks = Task::where('scheduled_date', '>=', $from)->where('scheduled_date', '<', $until)->count();

        $payments = Payment::whereHas('client')
            ->where('date', '>=', $from)
            ->where('date', '<', $until);
        $expenses = Expense::whereHas('client')
            ->where('date', '>=', $from)
            ->where('date', '<', $until);

        $totalPayments = (float) (clone $payments)->sum('amount');
        $totalExpenses = (float) (clone $expenses)->sum('amount');

        $monthExpression = match (DB::connection()->getDriverName()) {
            'pgsql' => 'EXTRACT(MONTH FROM date)::integer',
            'mysql', 'mariadb' => 'MONTH(date)',
            default => "CAST(strftime('%m', date) AS INTEGER)",
        };

        $monthlyRows = DB::query()
            ->fromSub(
                (clone $payments)->withoutGlobalScopes()->selectRaw(
                    "$monthExpression as month, amount as payments, 0 as expenses"
                )->where('user_id', $request->user()->id)
                    ->unionAll(
                        (clone $expenses)->withoutGlobalScopes()->selectRaw(
                            "$monthExpression as month, 0 as payments, amount as expenses"
                        )->where('user_id', $request->user()->id)
                    ),
                'financial_rows'
            )
            ->selectRaw('month, COALESCE(SUM(payments), 0) as payments, COALESCE(SUM(expenses), 0) as expenses')
            ->groupBy('month')
            ->orderBy('month')
            ->get()
            ->keyBy('month');

        $monthlyBreakdown = collect(range(1, 12))->map(function (int $month) use ($monthlyRows): array {
            $row = $monthlyRows->get($month);
            $payments = (float) ($row->payments ?? 0);
            $expenses = (float) ($row->expenses ?? 0);

            return [
                'month' => $month,
                'payments' => $payments,
                'revenue' => $payments - $expenses,
                'expenses' => $expenses,
            ];
        })->all();

        return new StatisticsResource([
            'year' => $year,
            'total_clients' => $totalClients,
            'total_tasks' => $totalTasks,
            'total_payments' => $totalPayments,
            'total_revenue' => $totalPayments - $totalExpenses,
            'total_expenses' => $totalExpenses,
            'monthly_breakdown' => $monthlyBreakdown,
        ]);
    }
}
