<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\CalendarRangeRequest;
use App\Http\Requests\StoreMomentRequest;
use App\Http\Requests\UpdateMomentRequest;
use App\Http\Resources\MomentResource;
use App\Models\Moment;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;

class MomentController extends Controller
{
    public function index(CalendarRangeRequest $request)
    {
        $query = Moment::query();

        if ($request->filled('week')) {
            $week = (string) $request->query('week');
            preg_match('/^(\d{4})-W(\d{2})$/', $week, $parts);
            $start = count($parts) === 3
                ? CarbonImmutable::now()->setISODate((int) $parts[1], (int) $parts[2], 1)
                : null;

            if (! $start || $start->format('o-\\WW') !== $week) {
                abort(422, 'The week must use the YYYY-WW format.');
            }

            $query->whereBetween('scheduled_date', [
                $start->toDateString(),
                $start->endOfWeek()->toDateString(),
            ]);
        } elseif ($request->filled('from') && $request->filled('to')) {
            $query->whereBetween('scheduled_date', [
                (string) $request->query('from'),
                (string) $request->query('to'),
            ]);
        }

        return MomentResource::collection(
            $query->orderBy('scheduled_date')->orderBy('hour')->get(),
        );
    }

    public function store(StoreMomentRequest $request)
    {
        $moment = Moment::create([
            ...$request->validated(),
            'user_id' => $request->user()->id,
        ]);

        return new MomentResource($moment);
    }

    public function update(UpdateMomentRequest $request, Moment $moment)
    {
        $moment->update($request->validated());

        return new MomentResource($moment);
    }

    public function destroy(Request $request, Moment $moment)
    {
        abort_unless($moment->user_id === $request->user()->id, 403);
        $moment->delete();

        return response()->noContent();
    }
}
