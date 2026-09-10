<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreExpenseCategoryRequest;
use App\Http\Requests\UpdateExpenseCategoryRequest;
use App\Http\Resources\ExpenseCategoryResource;
use App\Models\Expense;
use App\Models\ExpenseCategory;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ExpenseCategoryController extends Controller
{
    public function index(Request $request)
    {
        return ExpenseCategoryResource::collection(ExpenseCategory::orderBy('sort_order')->orderBy('name')->get());
    }

    public function store(StoreExpenseCategoryRequest $request)
    {
        $data = $request->validated();
        $data['user_id'] = $request->user()->id;
        $data['sort_order'] ??= ((int) ExpenseCategory::max('sort_order')) + 1;

        return new ExpenseCategoryResource(ExpenseCategory::create($data));
    }

    public function show(ExpenseCategory $expenseCategory)
    {
        $this->authorize('view', $expenseCategory);

        return new ExpenseCategoryResource($expenseCategory);
    }

    public function update(UpdateExpenseCategoryRequest $request, ExpenseCategory $expenseCategory)
    {
        $this->authorize('update', $expenseCategory);
        $data = $request->validated();

        DB::transaction(function () use ($expenseCategory, $data) {
            if (isset($data['name']) && $data['name'] !== $expenseCategory->name) {
                Expense::withoutGlobalScopes()
                    ->where('user_id', $expenseCategory->user_id)
                    ->where('category', $expenseCategory->name)
                    ->update(['category' => $data['name']]);
            }
            $expenseCategory->update($data);
        });

        return new ExpenseCategoryResource($expenseCategory->fresh());
    }

    public function destroy(ExpenseCategory $expenseCategory)
    {
        $this->authorize('delete', $expenseCategory);

        if ($expenseCategory->expenses()->exists()) {
            return response()->json(['message' => 'Reassign expenses before deleting this category.'], 422);
        }

        $expenseCategory->delete();

        return response()->noContent();
    }
}
