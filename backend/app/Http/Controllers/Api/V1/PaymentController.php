<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StorePaymentRequest;
use App\Http\Requests\UpdatePaymentRequest;
use App\Http\Resources\PaymentResource;
use App\Models\Task;
use App\Models\Payment;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;

class PaymentController extends Controller
{
    public function index(Request $request)
    {
        $query = Payment::whereHas('client')->orderByDesc('date')->orderByDesc('created_at');
        if ($request->filled('status')) {
            $query->where('status', $request->query('status'));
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
        $payments = $request->filled('page')
            ? $query->paginate(10)
            : $query->get();

        return PaymentResource::collection($payments)->additional([
            'summary' => ['total_amount' => $totalAmount],
        ]);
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
