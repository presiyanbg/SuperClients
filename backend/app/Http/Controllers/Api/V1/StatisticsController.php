<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StatisticsRequest;
use App\Http\Resources\StatisticsResource;
use App\Services\UserStatisticsService;

class StatisticsController extends Controller
{
    public function __construct(private readonly UserStatisticsService $statistics) {}

    public function __invoke(StatisticsRequest $request): StatisticsResource
    {
        $year = (int) $request->validated('year');
        return new StatisticsResource($this->statistics->forUser($request->user(), $year));
    }
}
