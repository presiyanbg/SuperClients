<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\BalanceResource;
use App\Services\UserBalanceService;
use Illuminate\Http\Request;

class BalanceController extends Controller
{
    public function __construct(private readonly UserBalanceService $balance) {}

    public function __invoke(Request $request): BalanceResource
    {
        return new BalanceResource($this->balance->forUser($request->user()));
    }
}
