<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\ExpenseResource;
use App\Models\Expense;
use Illuminate\Http\Request;

class ExpenseController extends Controller
{
    public function index(Request $request)
    {
        $expenses = Expense::with('status')->orderBy('date', 'desc')->paginate(25);
        return ExpenseResource::collection($expenses);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'job_id' => 'required|uuid|exists:jobs,id',
            'label' => 'required|string|max:255',
            'amount' => 'required|numeric|min:0.01',
            'date' => 'required|date_format:Y-m-d',
            'category' => 'required|in:materials,travel,printing,software,other',
            'expense_status_id' => 'required|uuid|exists:expense_statuses,id',
            'billable' => 'boolean',
            'markup' => 'nullable|integer|min:0|max:100',
            'rebill_paid' => 'boolean',
        ]);

        $expense = Expense::create($data);
        $expense->load('status');
        return new ExpenseResource($expense);
    }

    public function show(Expense $expense)
    {
        $expense->load('status');
        return new ExpenseResource($expense);
    }

    public function update(Request $request, Expense $expense)
    {
        $data = $request->validate([
            'label' => 'sometimes|required|string|max:255',
            'amount' => 'sometimes|required|numeric|min:0.01',
            'date' => 'sometimes|required|date_format:Y-m-d',
            'category' => 'sometimes|required|in:materials,travel,printing,software,other',
            'expense_status_id' => 'sometimes|required|uuid|exists:expense_statuses,id',
            'billable' => 'boolean',
            'markup' => 'nullable|integer|min:0|max:100',
            'rebill_paid' => 'boolean',
        ]);

        $expense->update($data);
        $expense->load('status');
        return new ExpenseResource($expense);
    }

    public function destroy(Expense $expense)
    {
        $expense->delete();
        return response()->noContent();
    }
}
<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreExpenseRequest;
use App\Http\Requests\UpdateExpenseRequest;
use App\Http\Resources\ExpenseResource;
use App\Models\Expense;
use Illuminate\Http\Request;

class ExpenseController extends Controller
{
    public function index(Request $request)
    {
        $expenses = Expense::with('status')->orderBy('date', 'desc')->get();
        return ExpenseResource::collection($expenses);
    }

    public function store(StoreExpenseRequest $request)
    {
        $data = $request->validated();
        $expense = Expense::create($data);
        $expense->load('status');
        return new ExpenseResource($expense);
    }

    public function show(Expense $expense)
    {
        $this->authorize('view', $expense);
        $expense->load('status');
        return new ExpenseResource($expense);
    }

    public function update(UpdateExpenseRequest $request, Expense $expense)
    {
        $this->authorize('update', $expense);
        $expense->update($request->validated());
        $expense->load('status');
        return new ExpenseResource($expense);
    }

    public function destroy(Expense $expense)
    {
        $this->authorize('delete', $expense);
        $expense->delete();
        return response()->noContent();
    }
}
