<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StorePaymentRequest;
use App\Http\Requests\UpdatePaymentRequest;
use App\Http\Resources\PaymentResource;
use App\Models\Job;
use App\Models\Payment;
use Illuminate\Http\Request;

class PaymentController extends Controller
{
    public function index(Request $request)
    {
        return PaymentResource::collection(Payment::orderByDesc('date')->orderByDesc('created_at')->get());
    }

    public function store(StorePaymentRequest $request)
    {
        $data = $request->validated();
        if (! empty($data['job_id'])) {
            Job::where('id', $data['job_id'])
                ->where('client_id', $data['client_id'])
                ->firstOrFail();
        }

        return new PaymentResource(Payment::create($data));
    }

    public function show(Payment $payment)
    {
        return new PaymentResource($payment);
    }

    public function update(UpdatePaymentRequest $request, Payment $payment)
    {
        $payment->update($request->validated());

        return new PaymentResource($payment->fresh());
    }

    public function destroy(Payment $payment)
    {
        $payment->delete();

        return response()->noContent();
    }
}
