<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreExpenseRequest;
use App\Http\Requests\UpdateExpenseRequest;
use App\Http\Resources\ExpenseResource;
use App\Models\Expense;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;

class ExpenseController extends Controller
{
    public function index(Request $request)
    {
        $query = Expense::whereHas('client')->orderBy('date', 'desc');
        if ($request->filled('status')) {
            $query->where('status', $request->query('status'));
        }
        if ($request->filled('client_id')) {
            $query->where('client_id', $request->query('client_id'));
        }
        if ($request->filled('category')) {
            $query->where('category', $request->query('category'));
        }
        if ($request->filled('from')) {
            $query->whereDate('date', '>=', $request->query('from'));
        }
        if ($request->filled('to')) {
            $query->whereDate('date', '<=', $request->query('to'));
        }
        if ($request->filled('month')) {
            $month = (string) $request->query('month');
            $start = CarbonImmutable::createFromFormat('!Y-m', $month);

            if (! $start || $start->format('Y-m') !== $month) {
                abort(422, 'The month must use the YYYY-MM format.');
            }

            $query->whereBetween('date', [
                $start->startOfMonth()->toDateString(),
                $start->endOfMonth()->toDateString(),
            ]);
        }

        $totalAmount = (float) (clone $query)->sum('amount');
        $expenses = $request->filled('page')
            ? $query->paginate(10)
            : $query->get();

        return ExpenseResource::collection($expenses)->additional([
            'summary' => ['total_amount' => $totalAmount],
        ]);
    }

    public function store(StoreExpenseRequest $request)
    {
        $data = $request->validated();
        $data['user_id'] = auth()->id();
        $expense = Expense::create($data);
        return new ExpenseResource($expense);
    }

    public function show(Expense $expense)
    {
        $this->authorize('view', $expense);
        return new ExpenseResource($expense);
    }

    public function update(UpdateExpenseRequest $request, Expense $expense)
    {
        $this->authorize('update', $expense);
        $expense->update($request->validated());
        return new ExpenseResource($expense);
    }

    public function destroy(Expense $expense)
    {
        $this->authorize('delete', $expense);
        $expense->delete();
        return response()->noContent();
    }
}
