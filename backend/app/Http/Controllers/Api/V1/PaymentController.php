<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StorePaymentRequest;
use App\Http\Requests\UpdatePaymentRequest;
use App\Http\Resources\PaymentResource;
use App\Models\Task;
use App\Models\Payment;
use App\Models\Expense;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;

class PaymentController extends Controller
{
    public function index(Request $request)
    {
        $query = Payment::whereHas('client')->orderByDesc('date')->orderByDesc('created_at');
        $this->applyFilters($query, $request);

        $totalAmount = (float) (clone $query)->sum('amount');
        $payments = $request->filled('page') ? $query->paginate(10) : $query->get();

        return PaymentResource::collection($payments)->additional([
            'summary' => ['total_amount' => $totalAmount],
        ]);
    }

    public function export(Request $request)
    {
        $payments = Payment::whereHas('client')->with(['client', 'task'])->orderBy('date');
        $expenses = Expense::whereHas('client')->with(['client', 'task'])->orderBy('date');
        $this->applyFilters($payments, $request);
        $this->applyFilters($expenses, $request, true);
        if ($request->filled('category')) $payments->whereRaw('1 = 0');
        if ($request->query('type') === 'payment') $expenses->whereRaw('1 = 0');
        if ($request->query('type') === 'expense') $payments->whereRaw('1 = 0');

        return response()->streamDownload(function () use ($payments, $expenses) {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['date', 'type', 'client', 'task', 'category', 'amount', 'note']);
            $rows = collect();
            foreach ($payments->get() as $payment) $rows->push([$payment->date?->toDateString(), 'payment', $payment->client?->name, $payment->task?->title, '', $payment->amount, $payment->notes]);
            foreach ($expenses->get() as $expense) $rows->push([$expense->date?->toDateString(), 'expense', $expense->client?->name, $expense->task?->title, $expense->category, $expense->amount, $expense->notes]);
            $rows->sortBy(fn ($row) => $row[0])->each(fn ($row) => fputcsv($out, $row));
            fclose($out);
        }, 'stickly-finances.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    private function applyFilters($query, Request $request, bool $supportsCategory = false): void
    {
        if ($request->filled('status')) $query->where('status', $request->query('status'));
        if ($request->filled('client_id')) $query->where('client_id', $request->query('client_id'));
        if ($supportsCategory && $request->filled('category')) $query->where('category', $request->query('category'));
        if ($request->filled('from')) $query->whereDate('date', '>=', $request->query('from'));
        if ($request->filled('to')) $query->whereDate('date', '<=', $request->query('to'));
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
    }

    public function store(StorePaymentRequest $request)
    {
        $data = $request->validated();
        if (! empty($data['task_id'])) {
            Task::where('id', $data['task_id'])
                ->where('client_id', $data['client_id'])
                ->firstOrFail();
        }

        $data['user_id'] = $request->user()->id;
        return new PaymentResource(Payment::create($data));
    }

    public function show(Payment $payment)
    {
        $this->authorize('view', $payment);
        return new PaymentResource($payment);
    }

    public function update(UpdatePaymentRequest $request, Payment $payment)
    {
        $this->authorize('update', $payment);
        $payment->update($request->validated());

        return new PaymentResource($payment->fresh());
    }

    public function destroy(Payment $payment)
    {
        $this->authorize('delete', $payment);
        $payment->delete();

        return response()->noContent();
    }
}
