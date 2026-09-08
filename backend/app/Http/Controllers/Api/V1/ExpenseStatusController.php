<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreExpenseStatusRequest;
use App\Http\Requests\UpdateExpenseStatusRequest;
use App\Http\Resources\StatusResource;
use App\Models\ExpenseStatus;
use Illuminate\Http\Request;

class ExpenseStatusController extends Controller
{
    public function index(Request $request)
    {
        return StatusResource::collection(ExpenseStatus::orderBy('label')->get());
    }

    public function store(StoreExpenseStatusRequest $request)
    {
        $status = ExpenseStatus::create($request->validated());

        return new StatusResource($status);
    }

    public function show(ExpenseStatus $expenseStatus)
    {
        return new StatusResource($expenseStatus);
    }

    public function update(UpdateExpenseStatusRequest $request, ExpenseStatus $expenseStatus)
    {
        $expenseStatus->update($request->validated());

        return new StatusResource($expenseStatus->fresh());
    }

    public function destroy(ExpenseStatus $expenseStatus)
    {
        $expenseStatus->delete();

        return response()->noContent();
    }
}
